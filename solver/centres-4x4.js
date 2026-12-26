// Builds the six centres of a 4x4, one after another:
//
//   1  the {white} centre, on top
//   2  the {yellow} centre on the other side
//   3  the four centres between them. The cube lies on its side for this, with
//      {white} on the left. When one centre is done, the cube rolls on
//
// One idea does it all: the lift. The two layers on the right carry a centre
// piece from the front up to the top, the top turns, and the layers come back.
// Only the front and the top change, so all other finished centres are safe.
//
// Four pieces with the same colour look alike, so we never ask which is which.
// We only remember the four places where that colour is. That leaves few enough
// patterns to work out the shortest way for every one of them, once.

import { FACES, FACE_NAMES } from '../engine/faces.js';
import { Cube } from '../engine/cube.js';
import { isWholeCubeTurn } from '../engine/move.js';
import { parseMoves } from '../engine/notation.js';
import { HOLDS, TO_BOTTOM, WHITE, YELLOW } from './method-tools.js';

const SIZE = 4;
const PER_FACE = 4;
const RING = ['F', 'R', 'B', 'L']; // The sides in order, when {white} is on top.

// ---- The 24 places of the centre pieces ----

const keyOf = ([x, y, z]) => (x + 3) * 64 + (y + 3) * 8 + z + 3;
const isCentre = ({ stickers }) => stickers.length === 1;
const HOMES = new Cube(SIZE).pieces.filter(isCentre);
// Four places in a row for each face, so that `place / 4` is the face.
const PLACES = FACE_NAMES.flatMap((face) => HOMES.filter(({ stickers: [colour] }) => colour === face));
const PLACE_NUMBER = new Map(PLACES.map(({ home }, i) => [keyOf(home), i]));
const placeOf = ({ position }) => PLACE_NUMBER.get(keyOf(position));
const faceOf = (place) => FACE_NAMES[Math.floor(place / PER_FACE)];

const journeys = new Map();

/** Where each place goes in some moves: journey[from] is the new place. */
function journeyOf(text) {
  if (!journeys.has(text)) {
    const cube = new Cube(SIZE).turnAll(parseMoves(text, SIZE));
    journeys.set(text, PLACES.map(({ id }) => placeOf(cube.pieces[id])));
  }
  return journeys.get(text);
}

const travel = (places, text) => places.map((place) => journeyOf(text)[place]);
const nameOf = (places) => [...places].sort((a, b) => a - b).join(' ');

/** The four places of each colour. */
function readPlaces(cube) {
  const places = Object.fromEntries(FACE_NAMES.map((face) => [face, []]));
  for (const piece of cube.pieces) if (isCentre(piece)) places[piece.stickers[0]].push(placeOf(piece));
  return places;
}

/** The face that is covered by these four places, or null. */
function wholeFace(places) {
  const face = faceOf(places[0]);
  return places.every((place) => faceOf(place) === face) ? face : null;
}

// ---- What is finished? ----

const directionOf = (face) => FACES[face].normal;
const opposite = (face) => FACE_NAMES.find((other) => directionOf(other).every((value, i) => value === (-directionOf(face)[i] || 0)));
const cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d].map((value) => value || 0);
const faceAt = (direction) => FACE_NAMES.find((face) => String(directionOf(face)) === String(direction));

/** Where should the four side centres go, if `colour` is at `face` and {white} is at `white`? */
function sidesAround(white, colour, face) {
  const sides = {};
  let at = face;
  for (let i = 0; i < RING.length; i += 1) {
    sides[RING[(RING.indexOf(colour) + i) % RING.length]] = at;
    at = faceAt(cross(directionOf(white), directionOf(at)));
  }
  return sides;
}

const isColourWhole = (colour) => (cube) => wholeFace(cube.pieces.filter((piece) => isCentre(piece) && piece.stickers[0] === colour).map(placeOf)) !== null;

export const hasWhiteCentre = isColourWhole(WHITE);

/** {white} and {yellow} are whole, and look away from each other. */
export function hasYellowCentre(cube) {
  const places = readPlaces(cube);
  const [white, yellow] = [WHITE, YELLOW].map((colour) => wholeFace(places[colour]));
  return Boolean(white && yellow) && yellow === opposite(white);
}

/** All six centres are whole, and every colour has the right neighbours. */
export function hasCentres(cube) {
  const places = readPlaces(cube);
  const faces = Object.fromEntries(FACE_NAMES.map((colour) => [colour, wholeFace(places[colour])]));
  if (FACE_NAMES.some((colour) => !faces[colour]) || faces[YELLOW] !== opposite(faces[WHITE])) return false;
  const wanted = sidesAround(faces[WHITE], 'F', faces.F);
  return RING.every((colour) => faces[colour] === wanted[colour]);
}

/** How many centre pieces already sit in a whole centre? */
export function countWholeCentres(cube) {
  return Object.values(readPlaces(cube)).filter(wholeFace).length;
}

// ---- The shortest way for every pattern ----

// [moves, what kind of step it is, its cost]. The front is easy to see and the
// back is not, so turns there cost more.
const withHalf = (face, kind, cost) => [[face, kind, cost], [`${face}'`, kind, cost], [`${face}2`, kind, Math.round(cost * 1.5)]];
const MAKE_ROOM = withHalf('U', 'centreRoom', 10);
const FROM = {
  F: [...withHalf('F', 'centreAim', 10), ["Rw U Rw'", 'lift', 30], ["Rw U2 Rw'", 'bigLift', 40]],
  D: [...withHalf('D', 'centreAimBelow', 13), ['Rw2 U Rw2', 'deepLift', 55], ['Rw2 U2 Rw2', 'bigDeepLift', 65]],
  B: [...withHalf('B', 'centreAimBack', 16), ["Rw' U Rw", 'backLift', 45], ["Rw' U2 Rw", 'bigBackLift', 55]],
};
const LOOK_ROUND = withHalf('y', 'centreSide', 6);

const TOP = [0, 1, 2, 3]; // U is the first face, so these are its places.
const tables = new Map();

/**
 * The best next step for every pattern, when pieces may come from the faces in
 * `from`. We begin with the finished centre on top and walk backwards.
 */
function tableFor(from, canLookRound = false) {
  const name = from + canLookRound;
  if (!tables.has(name)) tables.set(name, makeTable([...MAKE_ROOM, ...[...from].flatMap((face) => FROM[face]), ...(canLookRound ? LOOK_ROUND : [])]));
  return tables.get(name);
}

function makeTable(choices) {
  const steps = choices.map((choice) => {
    const back = [];
    journeyOf(choice[0]).forEach((to, start) => { back[to] = start; });
    return { choice, back };
  });
  const table = new Map([[nameOf(TOP), { cost: 0, choice: null }]]);
  const waiting = { 0: [TOP] }; // Patterns by their cost, so the cheapest come first.
  for (let cost = 0, last = 0; cost <= last; cost += 1) {
    for (const places of waiting[cost] ?? []) {
      if (table.get(nameOf(places)).cost < cost) continue; // We know a better way by now.
      for (const { choice, back } of steps) {
        const before = places.map((place) => back[place]);
        const total = cost + choice[2];
        const known = table.get(nameOf(before));
        if (known && known.cost <= total) continue;
        table.set(nameOf(before), { cost: total, choice });
        (waiting[total] ??= []).push(before);
        last = Math.max(last, total);
      }
    }
    delete waiting[cost];
  }
  return table;
}

// ---- The next step ----

const TO_TOP = Object.entries({ '': 'U', x2: 'D', x: 'F', "x'": 'B', "z'": 'R', z: 'L' });
const HOLD_COST = 8; // Holding the cube another way is quick, but it takes a moment to look again.

/** { kind, text, colour, focus } for a cube without all its centres. `focus` holds the ids of the pieces to watch. */
export function nextCentreStep(cube) {
  const places = readPlaces(cube);
  const { colour, ways, rollKind } = chooseWays(places);
  const plans = ways.map(({ hold, table, colour: own = colour }) => {
    const held = travel(places[own], hold);
    const { cost, choice } = table.get(nameOf(held));
    return { hold, table, colour: own, held, choice, cost: cost + (hold ? HOLD_COST : 0) };
  });
  const best = plans.reduce((a, b) => (b.cost < a.cost ? b : a));
  if (best.hold) return { kind: rollKind, text: best.hold, colour: best.colour, focus: findAnchor(cube, best) ?? findPassengers(cube, best) };
  return { kind: best.choice[1], text: best.choice[0], colour: best.colour, focus: findPassengers(cube, best) };
}

/** What comes next, and how could she hold the cube for it? */
function chooseWays(places) {
  const whole = Object.fromEntries(FACE_NAMES.map((colour) => [colour, wholeFace(places[colour])]));
  // The first centre: any side may be the top.
  if (!whole[WHITE] && !whole[YELLOW]) {
    return { colour: WHITE, rollKind: 'centreTop', ways: TO_TOP.map(([hold]) => ({ hold, table: tableFor('FD', true) })) };
  }
  // The second one, straight across. Usually that is {yellow}.
  const [first, second] = whole[WHITE] ? [WHITE, YELLOW] : [YELLOW, WHITE];
  if (whole[second] !== opposite(whole[first])) {
    return { colour: second, rollKind: 'centreDown', ways: [{ hold: TO_BOTTOM[directionOf(whole[first])], table: tableFor('F', true) }] };
  }
  return { ...chooseSide(places, whole), rollKind: whole[WHITE] === 'L' ? 'centreRoll' : 'centreLay' };
}

/** The four sides. {white} goes to the left, and x rolls the cube without moving {white} away. */
function chooseSide(places, whole) {
  const lying = HOLDS.filter((text) => faceAfter(whole[WHITE], text) === 'L');
  const holdWith = (wanted) => lying.find((text) => Object.entries(wanted).every(([colour, face]) => faceAfter(whole[colour], text) === face));
  const ready = RING.filter((colour) => whole[colour]);
  // Which of the finished ones have the right neighbours? We trust the biggest group.
  const groups = ready.map((colour) => {
    const wanted = sidesAround(whole[WHITE], colour, whole[colour]);
    return ready.filter((other) => whole[other] === wanted[other]);
  });
  const fitting = groups.reduce((a, b) => (b.length > a.length ? b : a), []);
  if (fitting.length === 0) {
    return { ways: RING.flatMap((colour) => shortestHolds(lying).map((hold) => ({ hold, colour, table: tableFor('FDB') }))) };
  }
  const next = (colour, steps) => RING[(RING.indexOf(colour) + steps) % RING.length];
  const [one] = fitting;
  let wanted = { [one]: 'B' };
  let from = 'FD';
  if (fitting.length > 1) {
    const pair = fitting.find((colour) => fitting.includes(next(colour, 1)));
    // Two neighbours go to the back and the bottom. Two opposite ones leave only the bottom to fetch from.
    wanted = pair ? neighbours(whole, lying, pair, next(pair, 1)) : { [one]: 'B', [fitting[1]]: 'F' };
    from = pair ? 'F' : 'D';
  }
  const hold = holdWith(wanted);
  const at = Object.fromEntries(fitting.map((colour) => [colour, faceAfter(whole[colour], hold)]));
  const all = sidesAround('L', one, at[one]);
  return { colour: RING.find((colour) => all[colour] === 'U'), ways: [{ hold, table: tableFor(from) }] };
}

/** With {white} on the left, only one of two neighbours can be at the back while the other is at the bottom. */
function neighbours(whole, lying, a, b) {
  const isPossible = lying.some((text) => faceAfter(whole[a], text) === 'B' && faceAfter(whole[b], text) === 'D');
  return isPossible ? { [a]: 'B', [b]: 'D' } : { [b]: 'B', [a]: 'D' };
}

const faceAfter = (face, text) => faceOf(journeyOf(text)[FACE_NAMES.indexOf(face) * PER_FACE]);

/** One hold for each of the four ways the cube can lie. */
function shortestHolds(holds) {
  const seen = new Map();
  for (const text of holds) if (!seen.has(faceAfter('U', text) + faceAfter('F', text))) seen.set(faceAfter('U', text) + faceAfter('F', text), text);
  return [...seen.values()];
}

/** When she holds the cube another way, a finished centre shows her how. It ends at the back, or else at the bottom or the left. */
function findAnchor(cube, { hold }) {
  const places = readPlaces(cube);
  const whole = FACE_NAMES.filter((colour) => wholeFace(places[colour]));
  const at = Object.fromEntries(whole.map((colour) => [faceAfter(wholeFace(places[colour]), hold), colour]));
  const colour = at.B ?? at.D ?? at.L;
  return colour ? cube.pieces.filter((piece) => isCentre(piece) && piece.stickers[0] === colour).map(({ id }) => id) : null;
}

/** Follow the way until the next lift. Which pieces will ride up in it? */
function findPassengers(cube, { hold, table, colour, held }) {
  const pieces = cube.pieces.filter((piece) => isCentre(piece) && piece.stickers[0] === colour);
  let places = held;
  for (;;) {
    const { choice } = table.get(nameOf(places));
    if (!choice) return pieces.map(({ id }) => id); // Only the hold is left to do.
    const next = travel(places, choice[0]);
    const riders = pieces.filter((_, i) => faceOf(places[i]) !== 'U' && faceOf(next[i]) === 'U');
    if (!isTurnOnly(choice[0]) && riders.length > 0) return riders.map(({ id }) => id);
    places = next;
  }
}

const isTurnOnly = (text) => { const moves = parseMoves(text, SIZE); return moves.length === 1 || moves.every((move) => isWholeCubeTurn(move, SIZE)); };
