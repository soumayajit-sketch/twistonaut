// Small helpers that both step-by-step solvers use.
//
// In every method {white} is built at the bottom, and {yellow} ends on top.
// Stickers are named after the side they started on: white is U, yellow is D.

import { FACES } from '../engine/faces.js';
import { isWholeCubeTurn } from '../engine/move.js';
import { parseMoves } from '../engine/notation.js';
import { applyOrientation } from '../engine/rotation.js';

export const WHITE = 'U';
export const YELLOW = 'D';
export const TOP_TURNS = ['', 'U', "U'", 'U2'];
export const WHOLE_TURNS = ['', 'y', "y'", 'y2'];

// Enough to hold a cube in every way, the ones with the fewest turns first.
const SINGLE = ['x', "x'", 'x2', 'y', "y'", 'y2', 'z', "z'", 'z2'];
export const HOLDS = ['', ...SINGLE, ...SINGLE.flatMap((a) => SINGLE.map((b) => `${a} ${b}`))];

// How to hold the cube so that a side which points this way ends at the bottom.
export const TO_BOTTOM = { '0,-1,0': '', '0,1,0': 'z2', '0,0,1': "x'", '0,0,-1': 'x', '1,0,0': 'z', '-1,0,0': "z'" };

const MOST_STEPS = 250; // Far more than ever needed. It only guards against a mistake in a method.

// These run many thousands of times, so they are written to be quick.
export const same = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
export const sameWay = (a, b) => same(a[0], b[0]) && same(a[1], b[1]) && same(a[2], b[2]);

/** Which way does the sticker of this colour look now? */
export const pointsTo = (piece, colour) => applyOrientation(piece.orientation, FACES[colour].normal)
  .map((value) => value || 0);

/** A copy of the cube after some moves. */
export const after = (cube, text) => cube.clone().turnAll(parseMoves(text, cube.size));

/**
 * Do one step after another until `isDone` says so. The cube you pass in is not
 * changed. With a `limit` it stops early, once the steps hold more layer turns
 * than that. `addNextStep(work)` looks at work.cube and calls addStep once.
 */
export function workStepByStep(cube, { isDone, limit = Infinity, addNextStep }) {
  const work = { cube: cube.clone(), steps: [], turns: 0 };
  while (!isDone(work.cube) && work.turns <= limit) {
    if (work.steps.length > MOST_STEPS) throw new Error('The step-by-step solver got lost.');
    addNextStep(work);
  }
  return work.steps;
}

/** `kind` chooses the words in lessons/words.js, and `pieces` are the ones to look at. */
export function addStep(work, kind, stage, text, pieces) {
  const { size } = work.cube;
  const moves = parseMoves(text, size);
  work.cube.turnAll(moves);
  work.turns += moves.filter((move) => !isWholeCubeTurn(move, size)).length;
  work.steps.push({ kind, stage, moves, focus: pieces.map(({ id }) => id) });
}

const CORNER_SPOTS = [[1, 1], [-1, 1], [-1, -1], [1, -1]]; // x and z, clockwise seen from above
const EDGE_SPOTS = [[0, 1], [-1, 0], [0, -1], [1, 0]];

/** Which of the four turns in `turns` brings one place above or beside another? */
export function turnThatBrings(turns, from, to) {
  const find = ([x, , z]) => {
    const [a, b] = [Math.sign(x), Math.sign(z)];
    const spots = a !== 0 && b !== 0 ? CORNER_SPOTS : EDGE_SPOTS;
    return spots.findIndex((spot) => spot[0] === a && spot[1] === b);
  };
  const quarters = (find(to) - find(from) + 4) % 4;
  return [turns[0], turns[1], turns[3], turns[2]][quarters];
}

/**
 * Where should the yellow sticker of the front left corner look before the
 * sunny sequence, when this many corners are yellow on top already?
 */
export const SUNNY_START = { 0: [-1, 0, 0], 1: [0, 1, 0], 2: [0, 0, 1] };

/** The next step to turn the top corners yellow. It is the same on the 2x2 and the 3x3. */
export function addSunnyStep(work, stage, sunny) {
  const { cube } = work;
  const corners = cube.pieces.filter(({ stickers }) => stickers.length === 3 && stickers.includes(YELLOW));
  const ready = corners.filter((piece) => same(pointsTo(piece, YELLOW), [0, 1, 0])).length;
  const starter = (each) => each.pieces.find(({ position: [x, y, z], stickers }) => stickers.length === 3 && x < 0 && y > 0 && z > 0);
  const turn = TOP_TURNS.find((text) => same(pointsTo(starter(after(cube, text)), YELLOW), SUNNY_START[ready]));
  if (turn) addStep(work, `sunnyStart${ready}`, stage, turn, [starter(after(cube, turn))]);
  else addStep(work, 'sunny', stage, sunny, corners);
}

/** The next step to move the last corners. Headlights are two matching corner stickers on one side. */
export function addSwapStep(work, stage, swap, whenInOrder) {
  const { cube } = work;
  const corners = cube.pieces.filter(({ stickers }) => stickers.length === 3 && stickers.includes(YELLOW));
  const ends = (face) => { const [top] = cube.readFace(face); return [top[0], top.at(-1)]; };
  const sides = ['F', 'R', 'B', 'L'].filter((face) => ends(face)[0].colour === ends(face)[1].colour);
  if (sides.length === 4) { whenInOrder(corners); return; }
  const turn = sides.length === 1 ? { B: '', L: 'U', R: "U'", F: 'U2' }[sides[0]] : '';
  if (turn) addStep(work, 'swapStart', stage, turn, ends(sides[0]).map(({ pieceId }) => cube.pieces[pieceId]));
  else addStep(work, sides.length === 1 ? 'swap' : 'swapAnywhere', stage, swap, corners);
}
