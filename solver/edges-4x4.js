// Pairs the edges of a 4x4. Every edge is made of two "twins": two pieces with
// the same two colours. The outside layers never pull a pair apart, so she can
// bring any twins to the front with them, and then:
//
//   handshake   one twin high at the front left, the other low at the front right.
//               They meet, and an edge that is not paired yet takes their place
//   flipFlop    when only two edges are left. Now both twins are high
//
// As with the centres, we work out the best next turn for every place once.

import { Cube } from '../engine/cube.js';
import { parseMoves } from '../engine/notation.js';

const SIZE = 4;
const COUNT = 24;
const keyOf = ([x, y, z]) => (x + 3) * 64 + (y + 3) * 8 + z + 3;
const isEdge = ({ stickers }) => stickers.length === 2;

const EDGES = new Cube(SIZE).pieces.filter(isEdge);
const NUMBER = new Map(EDGES.map(({ home }, i) => [keyOf(home), i]));
const placeAt = (position) => NUMBER.get(keyOf(position));
/** The place next to this one, on the same edge of the cube. */
const MATE = EDGES.map(({ home }) => placeAt(home.map((value) => (Math.abs(value) === 1 ? -value : value))));

const HIGH_LEFT = placeAt([-3, 1, 3]);
const HIGH_RIGHT = placeAt([3, 1, 3]);
const LOW_RIGHT = placeAt([3, -1, 3]);
// The edge at the top right comes down in the handshake: this piece to the left, and its mate to the right.
const COMES_LEFT = placeAt([3, 3, -1]);

const EASY = ['U', 'R', 'F'];
const TURNS = [
  ...['U', 'R', 'F', 'L', 'D', 'B'].flatMap((face) => ['', "'", '2'].map((ending) => ({
    text: face + ending, cost: Math.round((EASY.includes(face) ? 10 : 13) * (ending === '2' ? 1.5 : 1)), // Whole numbers, because they count the lists below.
  }))),
  ...['y', "y'", 'y2'].map((text) => ({ text, cost: text === 'y2' ? 8 : 6 })),
].map((turn) => {
  const cube = new Cube(SIZE).turnAll(parseMoves(turn.text, SIZE));
  const to = EDGES.map(({ id }) => placeAt(cube.pieces[id].position));
  const back = [];
  to.forEach((end, start) => { back[end] = start; });
  return { ...turn, to, back };
});

const pack = (places) => places.reduce((sum, place) => sum * COUNT + place, 0);
const tables = new Map();

/** For every place these pieces can be: how far is it to `goal`, and what is the first turn? */
function tableFor(goal) {
  const name = pack(goal);
  if (!tables.has(name)) tables.set(name, makeTable(goal));
  return tables.get(name);
}

function makeTable(goal) {
  const table = new Map([[pack(goal), { cost: 0, turn: null }]]);
  const waiting = { 0: [goal] };
  for (let cost = 0, last = 0; cost <= last; cost += 1) {
    for (const places of waiting[cost] ?? []) {
      if (table.get(pack(places)).cost < cost) continue;
      for (const turn of TURNS) {
        const before = places.map((place) => turn.back[place]);
        const total = cost + turn.cost;
        const known = table.get(pack(before));
        if (known && known.cost <= total) continue;
        table.set(pack(before), { cost: total, turn });
        (waiting[total] ??= []).push(before);
        last = Math.max(last, total);
      }
    }
    delete waiting[cost];
  }
  return table;
}

/** What is where: pieceAt[place], and the twin of each piece. */
function readEdges(cube) {
  const pieceAt = [];
  for (const piece of cube.pieces) if (isEdge(piece)) pieceAt[placeAt(piece.position)] = piece;
  return pieceAt;
}

const areTwins = (a, b) => a.stickers[0] === b.stickers[0] && a.stickers[1] === b.stickers[1];

/** How many of the 12 edges have both twins together? */
export function countPairs(cube) {
  const pieceAt = readEdges(cube);
  return pieceAt.filter((piece, place) => place < MATE[place] && areTwins(piece, pieceAt[MATE[place]])).length;
}

export const hasPairs = (cube) => countPairs(cube) === COUNT / 2;
/** Only the last two edges are left, or none. One piece alone can never be left over. */
export const hasMostPairs = (cube) => countPairs(cube) >= COUNT / 2 - 2;

/** The edge pieces that are not next to their twin. */
export function findLooseEdges(cube) {
  const pieceAt = readEdges(cube);
  return pieceAt.filter((piece, place) => !areTwins(piece, pieceAt[MATE[place]]));
}

const MORE_PAIRS = 45; // A handshake that makes two pairs at once is worth a few turns more.

/** { kind, text, focus } for a cube whose edges are not all paired yet. */
export function nextEdgeStep(cube) {
  const pieceAt = readEdges(cube);
  const twinPlace = pieceAt.map((piece, place) => pieceAt.findIndex((other, at) => at !== place && areTwins(piece, other)));
  const loose = pieceAt.flatMap((_, place) => (twinPlace[place] === MATE[place] ? [] : [place]));
  return loose.length === 4 ? planFlipFlop(pieceAt, twinPlace, loose) : planHandshake(pieceAt, twinPlace, loose);
}

function planHandshake(pieceAt, twinPlace, loose) {
  const table = tableFor([HIGH_LEFT, LOW_RIGHT, COMES_LEFT]);
  let best = { value: Infinity };
  for (const place of loose) {
    const twin = twinPlace[place];
    for (const other of loose) {
      if ([place, twin, MATE[place], MATE[twin]].includes(other)) continue;
      const { cost, turn } = table.get(pack([place, twin, other]));
      // Does the edge that comes down find its own twins there?
      const extra = (twinPlace[other] === MATE[place]) + (twinPlace[MATE[other]] === MATE[twin]);
      const value = cost - extra * MORE_PAIRS;
      if (value < best.value) best = { value, turn, twins: [place, twin], other };
    }
  }
  const { turn, twins, other } = best;
  const areReady = twins[0] === HIGH_LEFT && twins[1] === LOW_RIGHT;
  const ids = (places) => places.map((place) => pieceAt[place].id);
  if (!turn) return { kind: 'handshake', text: null, focus: ids(twins) };
  return areReady
    ? { kind: 'looseEdge', text: turn.text, focus: ids([other, MATE[other]]) }
    : { kind: turn.text.startsWith('y') ? 'twinsHold' : 'twinsMove', text: turn.text, focus: ids(twins) };
}

function planFlipFlop(pieceAt, twinPlace, loose) {
  const table = tableFor([HIGH_LEFT, HIGH_RIGHT]);
  const plans = loose.map((place) => ({ twins: [place, twinPlace[place]], ...table.get(pack([place, twinPlace[place]])) }));
  const { turn, twins } = plans.reduce((a, b) => (b.cost < a.cost ? b : a));
  const focus = twins.map((place) => pieceAt[place].id);
  if (!turn) return { kind: 'flipFlop', text: null, focus };
  return { kind: turn.text.startsWith('y') ? 'lastTwinsHold' : 'lastTwinsMove', text: turn.text, focus };
}
