// Finds a short way to solve a 3x3, usually 19 to 22 turns. The idea is by
// Herbert Kociemba and is called the two-phase method:
//
//   Phase 1  Turn the cube until every piece is "the right way up", and the
//            four edges of the middle layer are back in the middle layer.
//   Phase 2  Finish with U and D turns, and half turns of the other sides.
//
// Searching all cubes at once would take for ever, but each phase alone is
// small enough. Before searching we fill tables that say how many turns are
// needed at the very least. Then we can stop early when a way cannot work.
//
// The answer is short, but there may be an even shorter one.

import { Cube } from '../engine/cube.js';
import { FACES, faceFromDirection } from '../engine/faces.js';
import { parseMove } from '../engine/notation.js';
import { applyOrientation } from '../engine/rotation.js';

// Each place on the cube, named by its sides. The order matters: corners are
// named clockwise, and the first side is the one that must point up or down.
const CORNERS = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGES = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];
const TURNS = ['U', 'R', 'F', 'D', 'L', 'B'].flatMap((face) => [face, `${face}2`, `${face}'`]);
const PHASE_2_TURNS = TURNS.flatMap((name, i) => (/^[UD]|2$/.test(name) ? [i] : []));

const TWISTS = 2187; // 3^7 ways to twist the corners
const FLIPS = 2048; // 2^11 ways to flip the edges
const SLICES = 495; // Places where the four middle edges can be
const ORDERS = 40320; // 8! orders of eight pieces
const SLICE_ORDERS = 24; // 4! orders of the four middle edges
const UNKNOWN = 255;

const MOST_PHASE_1 = 13;
const MOST_PHASE_2 = 11;
const TRIES = 1500; // More tries give shorter answers and take longer.

let tables = null; // Filled the first time somebody asks. That takes about a second.

/** The moves as text, such as "R U2 F'". The cube is described as she sees it. */
export function findShortWay(cube) {
  tables ??= buildTables();
  return search(readPieces(cube)).map((turn) => TURNS[turn]).join(' ');
}

// ---- From the cube to numbers ----

/**
 * For each place: which piece is there (corners, edges), and how it is turned
 * (twist, flip). Colours are named after where their centres are now.
 */
export function readPieces(cube) {
  const place = {};
  for (const { stickers, position } of cube.pieces) {
    if (stickers.length === 1) place[stickers[0]] = faceFromDirection(position.map((value) => value / 2));
  }
  const pieces = { corners: [], twist: [], edges: [], flip: [] };
  for (const piece of cube.pieces.filter(({ stickers }) => stickers.length > 1)) {
    const names = piece.stickers.map((colour) => place[colour]);
    const looks = piece.stickers.map((colour) => faceFromDirection(applyOrientation(piece.orientation, FACES[colour].normal)));
    const [list, order, turned] = names.length === 3 ? [CORNERS, 'corners', 'twist'] : [EDGES, 'edges', 'flip'];
    const find = (sides) => list.findIndex((name) => sides.every((side) => name.includes(side)));
    const [who, where] = [find(names), find(looks)];
    pieces[order][where] = who;
    pieces[turned][where] = list[where].indexOf(looks[names.indexOf(list[who][0])]);
  }
  return pieces;
}

/** The pieces after one more turn. `turn` is described by what it does to a solved cube. */
function turnPieces(from, turn) {
  return {
    corners: turn.corners.map((source) => from.corners[source]),
    twist: turn.corners.map((source, i) => (from.twist[source] + turn.twist[i]) % 3),
    edges: turn.edges.map((source) => from.edges[source]),
    flip: turn.edges.map((source, i) => (from.flip[source] + turn.flip[i]) % 2),
  };
}

const twistNumber = ({ twist }) => twist.slice(0, 7).reduce((sum, value) => sum * 3 + value, 0);
const flipNumber = ({ flip }) => flip.slice(0, 11).reduce((sum, value) => sum * 2 + value, 0);
const cornerNumber = ({ corners }) => orderNumber(corners);
const edgeNumber = ({ edges }) => orderNumber(edges.slice(0, 8));
const sliceOrderNumber = ({ edges }) => orderNumber(edges.slice(8).map((edge) => edge - 8));
const isMiddle = (edge) => edge >= 8;

/** Gives every order of a list its own number, from 0. */
function orderNumber(list) {
  let number = 0;
  for (let i = 0; i < list.length; i += 1) {
    let smaller = 0;
    for (let j = i + 1; j < list.length; j += 1) if (list[j] < list[i]) smaller += 1;
    number = number * (list.length - i) + smaller;
  }
  return number;
}

function orderFromNumber(number, length) {
  const digits = [];
  let rest = number;
  for (let base = 1; base <= length; base += 1) { digits.unshift(rest % base); rest = Math.floor(rest / base); }
  const left = Array.from({ length }, (_, i) => i);
  return digits.map((digit) => left.splice(digit, 1)[0]);
}

// ---- Tables ----

function buildTables() {
  const turns = TURNS.map((name) => readPieces(new Cube(3).turn(parseMove(name, 3))));
  const sliceSets = findSliceSets();
  const sliceNumber = ({ edges }) => sliceSets.numbers.get(edges.reduce((mask, edge, i) => mask | (isMiddle(edge) ? 1 << i : 0), 0));
  const digits = (number, base, length) => {
    const list = [];
    let rest = number;
    for (let i = 0; i < length; i += 1) { list.unshift(rest % base); rest = Math.floor(rest / base); }
    const sum = list.reduce((total, value) => total + value, 0);
    return [...list, (base - (sum % base)) % base]; // The last one follows from the others.
  };
  const twelve = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const solved = { corners: twelve.slice(0, 8), twist: Array(8).fill(0), edges: twelve, flip: Array(12).fill(0) };
  const makeTurns = (count, create, read, list) => {
    const table = new Uint16Array(count * list.length);
    for (let i = 0; i < count; i += 1) {
      const pieces = { ...solved, ...create(i) };
      list.forEach((turn, n) => { table[i * list.length + n] = read(turnPieces(pieces, turns[turn])); });
    }
    return table;
  };
  const all = TURNS.map((_, i) => i);
  const twist = makeTurns(TWISTS, (i) => ({ twist: digits(i, 3, 7) }), twistNumber, all);
  const flip = makeTurns(FLIPS, (i) => ({ flip: digits(i, 2, 11) }), flipNumber, all);
  const slice = makeTurns(SLICES, (i) => ({ edges: sliceSets.lists[i] }), sliceNumber, all);
  const corners = makeTurns(ORDERS, (i) => ({ corners: orderFromNumber(i, 8) }), cornerNumber, PHASE_2_TURNS);
  const edges = makeTurns(ORDERS, (i) => ({ edges: [...orderFromNumber(i, 8), 8, 9, 10, 11] }), edgeNumber, PHASE_2_TURNS);
  const sliceOrder = makeTurns(SLICE_ORDERS, (i) => (
    { edges: [...twelve.slice(0, 8), ...orderFromNumber(i, 4).map((edge) => edge + 8)] }), sliceOrderNumber, PHASE_2_TURNS);
  const home = sliceNumber(solved);
  return {
    turns, sliceNumber, home, twist, flip, slice, corners, edges, sliceOrder,
    twistSlice: countDistances(twist, slice, SLICES, home, TURNS.length),
    flipSlice: countDistances(flip, slice, SLICES, home, TURNS.length),
    cornerSlice: countDistances(corners, sliceOrder, SLICE_ORDERS, 0, PHASE_2_TURNS.length),
    edgeSlice: countDistances(edges, sliceOrder, SLICE_ORDERS, 0, PHASE_2_TURNS.length),
  };
}

/** All 495 ways to place the middle edges, as lists of edges, and their numbers. */
function findSliceSets() {
  const [lists, numbers] = [[], new Map()];
  for (let mask = 0; mask < 4096; mask += 1) {
    const isChosen = (i) => (mask >> i) % 2 === 1;
    if (EDGES.filter((_, i) => isChosen(i)).length !== 4) continue;
    let [middle, other] = [8, 0];
    numbers.set(mask, lists.length);
    lists.push(EDGES.map((_, i) => (isChosen(i) ? middle++ : other++)));
  }
  return { lists, numbers };
}

/** For every pair of numbers: how many turns to bring both home? We walk outwards from home. */
function countDistances(first, second, secondCount, secondHome, turnCount) {
  const distances = new Uint8Array((first.length / turnCount) * secondCount).fill(UNKNOWN);
  let edge = [secondHome]; // The first number is 0 at home.
  distances[secondHome] = 0;
  for (let distance = 1; edge.length > 0; distance += 1) {
    const next = [];
    for (const place of edge) {
      const b = place % secondCount;
      const a = (place - b) / secondCount;
      for (let turn = 0; turn < turnCount; turn += 1) {
        const reached = first[a * turnCount + turn] * secondCount + second[b * turnCount + turn];
        if (distances[reached] === UNKNOWN) {
          distances[reached] = distance;
          next.push(reached);
        }
      }
    }
    edge = next;
  }
  return distances;
}

// ---- The search ----

function search(start) {
  const from = { twist: twistNumber(start), flip: flipNumber(start), slice: tables.sliceNumber(start) };
  const work = { start, way: [], best: null, tries: 0 };
  for (let depth = 0; depth <= MOST_PHASE_1; depth += 1) {
    if (work.best && depth >= work.best.length) break;
    phase1(work, from.twist, from.flip, from.slice, depth);
    if (isGoodEnough(work)) break;
  }
  return work.best;
}

const isGoodEnough = ({ best, tries }) => best !== null && tries >= TRIES;

/** U then U is one turn, and U then D is the same as D then U. So some turns need no try. */
function isRepeat(turn, last) {
  if (last === undefined) return false;
  const [face, before] = [Math.floor(turn / 3), Math.floor(last / 3)];
  return face === before || face === before - 3;
}
const ALL_TURNS = TURNS.map((_, i) => i);
const TURNS_AFTER = ALL_TURNS.map((last) => ALL_TURNS.filter((turn) => !isRepeat(turn, last)));

/** This runs millions of times, so it looks everything up only once. */
function phase1(work, twist, flip, slice, left) {
  const last = work.way.at(-1);
  if (left === 0) {
    const isDone = twist === 0 && flip === 0 && slice === tables.home;
    // If the last turn fits in phase 2, a shorter phase 1 has found this way already.
    if (isDone && (last === undefined || !PHASE_2_TURNS.includes(last))) tryPhase2(work);
    return;
  }
  const { twistSlice, flipSlice } = tables;
  const [twistRow, flipRow, sliceRow] = [twist * 18, flip * 18, slice * 18];
  for (const turn of last === undefined ? ALL_TURNS : TURNS_AFTER[last]) {
    const nextSlice = tables.slice[sliceRow + turn];
    const nextTwist = tables.twist[twistRow + turn];
    if (twistSlice[nextTwist * SLICES + nextSlice] >= left) continue;
    const nextFlip = tables.flip[flipRow + turn];
    if (flipSlice[nextFlip * SLICES + nextSlice] >= left) continue;
    work.way.push(turn);
    phase1(work, nextTwist, nextFlip, nextSlice, left - 1);
    work.way.pop();
    if (isGoodEnough(work)) return;
  }
}

function tryPhase2(work) {
  work.tries += 1;
  const pieces = work.way.reduce((from, turn) => turnPieces(from, tables.turns[turn]), work.start);
  const [corners, edges, sliceOrder] = [cornerNumber(pieces), edgeNumber(pieces), sliceOrderNumber(pieces)];
  const most = Math.min(MOST_PHASE_2, (work.best?.length ?? Infinity) - work.way.length - 1);
  const first = lowerBound(corners, edges, sliceOrder);
  for (let depth = first; depth <= most; depth += 1) {
    const ending = phase2(corners, edges, sliceOrder, depth, [], work.way.at(-1));
    if (ending) { work.best = [...work.way, ...ending]; return; }
  }
}

const lowerBound = (corners, edges, sliceOrder) => Math.max(
  tables.cornerSlice[corners * SLICE_ORDERS + sliceOrder], tables.edgeSlice[edges * SLICE_ORDERS + sliceOrder]);

function phase2(corners, edges, sliceOrder, left, way, last) {
  if (left === 0) return corners === 0 && edges === 0 && sliceOrder === 0 ? [...way] : null;
  for (let i = 0; i < PHASE_2_TURNS.length; i += 1) {
    const turn = PHASE_2_TURNS[i];
    if (isRepeat(turn, last)) continue;
    const [a, b, c] = [tables.corners[corners * 10 + i], tables.edges[edges * 10 + i], tables.sliceOrder[sliceOrder * 10 + i]];
    if (lowerBound(a, b, c) > left - 1) continue;
    way.push(turn);
    const found = phase2(a, b, c, left - 1, way, turn);
    way.pop();
    if (found) return found;
  }
  return null;
}
