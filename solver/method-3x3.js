// Solves a 3x3 the way she learns it, one stage at a time:
//
//   daisy        four white petals around the yellow centre, on top
//   cross        each petal goes down to its own centre
//   corners      white corners, with Zib's twist from World 1
//   middle       four edges slide into the middle layer
//   yellowCross  the "sandwich"
//   yellowFace   the "sunny" sequence from World 1
//   lastCorners  headlights and the "swap" from World 1
//   lastEdges    the "carousel"
//
// The answers look just like those of method-2x2.js. A centre never moves away
// from the other centres, so the centres tell us where every piece belongs.

import { FACES, faceFromDirection } from '../engine/faces.js';
import { Cube } from '../engine/cube.js';
import {
  TOP_TURNS, TO_BOTTOM, WHITE, WHOLE_TURNS, YELLOW, addStep, addSunnyStep, addSwapStep, after, pointsTo, same,
  turnThatBrings, workStepByStep,
} from './method-tools.js';
import { SEQUENCES } from './sequences.js';

const UP = [0, 1, 0];
const IN_FRONT = [0, 0, 1];
const FRONT_RIGHT = [1, 0, 1];
const BACK = [0, 0, -1];

// A piece keeps its place in cube.pieces for ever, so we need to look only once.
const PIECES = new Cube(3).pieces;
const find = (stickers, colour) => PIECES.filter((piece) => piece.stickers.length === stickers
  && (!colour || piece.stickers.includes(colour))).map(({ id }) => id);
const CENTRES = find(1);
const WHITE_EDGES = find(2, WHITE);
const WHITE_CORNERS = find(3, WHITE);
const YELLOW_EDGES = find(2, YELLOW);
const YELLOW_CORNERS = find(3, YELLOW);
const MIDDLE_EDGES = find(2).filter((id) => !WHITE_EDGES.includes(id) && !YELLOW_EDGES.includes(id));

const get = (cube, ids) => ids.map((id) => cube.pieces[id]);
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// ---- What is finished? ----

/** Where each colour belongs: the direction of its centre. */
function readCentres(cube) {
  return Object.fromEntries(get(cube, CENTRES).map(({ stickers: [colour], position }) => [colour, position.map((value) => value / 2)]));
}

/** A piece is home when each of its stickers looks the same way as its centre. */
const isHome = (piece, centres) => piece.stickers.every((colour) => same(pointsTo(piece, colour), centres[colour]));

export const isPieceHome = (cube, piece) => isHome(piece, readCentres(cube));

function areHome(cube, ids) {
  const centres = readCentres(cube);
  return get(cube, ids).every((piece) => isHome(piece, centres));
}

/** How many edges and corners are home? */
export function countHome(cube) {
  const centres = readCentres(cube);
  return cube.pieces.filter((piece) => piece.stickers.length > 1 && isHome(piece, centres)).length;
}

const isPetal = (piece, centres) => same(pointsTo(piece, WHITE), centres[YELLOW]);
const areYellowUp = (cube, ids) => {
  const top = readCentres(cube)[YELLOW];
  return get(cube, ids).every((piece) => same(pointsTo(piece, YELLOW), top));
};

/** Four real petals around the yellow centre. */
export function hasFullDaisy(cube) {
  const centres = readCentres(cube);
  return get(cube, WHITE_EDGES).every((piece) => isPetal(piece, centres));
}

/** The daisy is behind her: every white edge is a petal, or is in the cross already. */
export function hasDaisy(cube) {
  const centres = readCentres(cube);
  return get(cube, WHITE_EDGES).every((piece) => isPetal(piece, centres) || isHome(piece, centres));
}

export const hasCross = (cube) => areHome(cube, WHITE_EDGES);
export const hasFirstLayer = (cube) => areHome(cube, WHITE_EDGES) && areHome(cube, WHITE_CORNERS);
export const hasTwoLayers = (cube) => hasFirstLayer(cube) && areHome(cube, MIDDLE_EDGES);
export const hasYellowCross = (cube) => hasTwoLayers(cube) && areYellowUp(cube, YELLOW_EDGES);
export const hasYellowFace = (cube) => hasYellowCross(cube) && areYellowUp(cube, YELLOW_CORNERS);
export const hasLastCorners = (cube) => hasYellowFace(cube) && areHome(cube, YELLOW_CORNERS);

export const STAGES = [
  { name: 'daisy', isDone: hasDaisy },
  { name: 'cross', isDone: hasCross },
  { name: 'corners', isDone: hasFirstLayer },
  { name: 'middle', isDone: hasTwoLayers },
  { name: 'yellowCross', isDone: hasYellowCross },
  { name: 'yellowFace', isDone: hasYellowFace },
  { name: 'lastCorners', isDone: hasLastCorners },
  { name: 'lastEdges', isDone: (cube) => cube.isSolved() },
];

// ---- One step after another ----

/** Solve until `isDone` says so. With a `limit` it stops after about that many turns. */
export function solveByMethod(cube, isDone = (each) => each.isSolved(), limit = Infinity) {
  return workStepByStep(cube, { isDone, limit, addNextStep });
}

/** Only the very next step. */
export function nextStep(cube) {
  const work = { cube: cube.clone(), steps: [], turns: 0 };
  addNextStep(work);
  return work.steps[0];
}

/** For the daisy level: make four petals, even if a white edge is home already. */
export function solveDaisy(cube, limit = Infinity) {
  const addNext = (work) => { if (!addHoldStep(work)) addPetalStep(work, isPetal); };
  return workStepByStep(cube, { isDone: hasFullDaisy, limit, addNextStep: addNext });
}

function addNextStep(work) {
  const { cube } = work;
  if (addHoldStep(work)) return;
  if (!hasDaisy(cube)) addPetalStep(work, (piece, centres) => isPetal(piece, centres) || isHome(piece, centres));
  else if (!hasCross(cube)) addCrossStep(work);
  else if (!hasFirstLayer(cube)) addCornerStep(work);
  else if (!hasTwoLayers(cube)) addMiddleStep(work);
  else if (!hasYellowCross(cube)) addSandwichStep(work);
  else if (!hasYellowFace(cube)) addSunnyStep(work, 'yellowFace', SEQUENCES.sunny);
  else if (!hasLastCorners(cube)) addSwapStep(work, 'lastCorners', SEQUENCES.swap, (corners) => lineUpCorners(work, corners));
  else addCarouselStep(work);
}

/** White belongs at the bottom. The first step says so if it is not. */
function addHoldStep(work) {
  const white = work.cube.pieces[CENTRES.find((id) => PIECES[id].stickers[0] === WHITE)];
  const hold = TO_BOTTOM[pointsTo(white, WHITE)];
  if (hold) addStep(work, 'holdCentre', STAGES.find(({ isDone }) => !isDone(work.cube)).name, hold, [white]);
  return Boolean(hold);
}

// ---- Stage 1: the daisy ----

function addPetalStep(work, isSettled) {
  const { cube } = work;
  const centres = readCentres(cube);
  const plans = get(cube, WHITE_EDGES).filter((piece) => !isSettled(piece, centres)).map(({ id }) => planPetal(cube, id, isSettled));
  const { step: [kind, text], id } = plans.reduce((best, plan) => (plan.cost < best.cost ? plan : best));
  addStep(work, kind, 'daisy', text, [cube.pieces[id]]);
}

/** Try the whole way for one petal on a copy, and count what it costs. */
function planPetal(cube, id, isSettled) {
  const centres = readCentres(cube);
  const settled = (each) => get(each, WHITE_EDGES).filter((piece) => isSettled(piece, centres)).length;
  const step = nextPetalMove(cube, id);
  let copy = cube;
  let cost = 0;
  while (!isPetal(copy.pieces[id], centres)) {
    const [, text] = nextPetalMove(copy, id);
    copy = after(copy, text);
    cost += text.endsWith('2') ? 1.5 : 1;
    if (text.startsWith('B')) cost += 0.5; // The back is hard to see.
  }
  return { id, step, cost: cost + 4 * Math.max(0, settled(cube) + 1 - settled(copy)) };
}

/** The next turn for one white edge: [kind, move]. Yellow is on top. */
function nextPetalMove(cube, id) {
  const { position } = cube.pieces[id];
  const white = pointsTo(cube.pieces[id], WHITE);
  const [x, y, z] = position.map(Math.sign);
  const isFree = (place) => !cube.pieces.some((piece) => piece.stickers.length === 2 && piece.stickers.includes(WHITE)
    && same(pointsTo(piece, WHITE), UP) && same(piece.position.map(Math.sign), place));
  const makeRoom = (place, next) => {
    const spots = { '': place, U: [place[2], 1, -place[0]], "U'": [-place[2], 1, place[0]], U2: [-place[0], 1, -place[2]] };
    const turn = TOP_TURNS.find((text) => isFree(spots[text].map((value) => value || 0)));
    return turn ? ['petalRoom', turn] : next;
  };
  if (y === 0) {
    // The white sticker looks along one side, and the other side can lift it.
    const side = white[0] === 0 ? [x, 0, 0] : [0, 0, z];
    const lift = quarterThatBrings([x, 0, z], add(side, UP), faceFromDirection(side));
    return makeRoom(add(side, UP), ['petalUp', lift]);
  }
  const side = [x, 0, z];
  const face = faceFromDirection(side);
  if (white[1] !== 0) return makeRoom(add(side, UP), ['petalFlip', `${face}2`]);
  // White looks sideways. A quarter turn brings the edge to the middle layer first.
  const out = [face, `${face}'`].find((text) => {
    const [ax, , az] = after(cube, text).pieces[id].position.map(Math.sign);
    return isFree(add([ax - x, 0, az - z], UP));
  }) ?? face;
  return y > 0 ? ['petalOut', out] : makeRoom(add(side, UP), ['petalOut', out]);
}

/** Turn a side a quarter, one way or the other, so that `from` comes to `to`. */
function quarterThatBrings(from, to, face) {
  const { normal } = FACES[face];
  // Clockwise around the side, seen from outside, is the cross product with its normal.
  const start = from.map((value, i) => (normal[i] === 0 ? value : 0));
  const clockwise = [
    start[1] * normal[2] - start[2] * normal[1], start[2] * normal[0] - start[0] * normal[2], start[0] * normal[1] - start[1] * normal[0],
  ];
  return same(add(clockwise, normal), to) ? face : `${face}'`;
}

// ---- Stage 2: the cross ----

function addCrossStep(work) {
  const { cube } = work;
  const centres = readCentres(cube);
  const plans = get(cube, WHITE_EDGES).filter((piece) => isPetal(piece, centres)).map((piece) => {
    const centre = centres[piece.stickers.find((colour) => colour !== WHITE)];
    const turn = turnThatBrings(TOP_TURNS, piece.position, centre);
    const cost = { '': 0, U: 2, "U'": 2, U2: 3 }[turn] + (same(centre, BACK) ? 0.5 : 0) - (same(centre, IN_FRONT) ? 0.2 : 0);
    return { piece, centre, turn, cost };
  });
  const { piece, centre, turn } = plans.reduce((best, plan) => (plan.cost < best.cost ? plan : best));
  if (turn) addStep(work, 'petalMatch', 'cross', turn, [piece]);
  else addStep(work, 'petalDown', 'cross', `${faceFromDirection(centre)}2`, [piece]);
}

// ---- Stage 3: the white corners ----

function addCornerStep(work) {
  const { cube } = work;
  const centres = readCentres(cube);
  const plans = get(cube, WHITE_CORNERS).filter((piece) => !isHome(piece, centres)).map((piece) => planCorner(cube, piece, centres));
  const { kind, text, id } = plans.reduce((best, plan) => (plan.cost < best.cost ? plan : best));
  addStep(work, kind, 'corners', text, [work.cube.pieces[id]]);
}

function planCorner(cube, { id, stickers, position }, centres) {
  const gap = stickers.map((colour) => centres[colour]).reduce(add);
  const isOnTop = position[1] > 0;
  const isInOwnGap = same(position.map(Math.sign), gap);
  const whole = turnThatBrings(WHOLE_TURNS, isOnTop ? gap : position, FRONT_RIGHT);
  const held = after(cube, whole);
  const above = isOnTop ? turnThatBrings(TOP_TURNS, held.pieces[id].position, FRONT_RIGHT) : '';
  const twists = isOnTop || isInOwnGap ? countTwists(after(held, above), id) : 4;
  const cost = twists * 4 + (whole ? 0.5 : 0) + (above ? 1 : 0);
  if (whole) return { id, cost, kind: 'bringGap', text: whole };
  if (above) return { id, cost, kind: 'aboveGap', text: above };
  return { id, cost, kind: isOnTop || isInOwnGap ? 'twist' : 'rescue', text: SEQUENCES.twist };
}

function countTwists(start, id) {
  const centres = readCentres(start);
  let cube = start;
  let count = 0;
  while (!isHome(cube.pieces[id], centres) && count < 6) {
    cube = after(cube, SEQUENCES.twist);
    count += 1;
  }
  return count;
}

// ---- Stage 4: the middle layer ----

function addMiddleStep(work) {
  const { cube } = work;
  const centres = readCentres(cube);
  const waiting = get(cube, MIDDLE_EDGES).filter((piece) => !isHome(piece, centres));
  const plans = waiting.filter(({ position }) => position[1] > 0).map((piece) => planSlide(piece, centres));
  if (plans.length > 0) {
    const { kind, text, id } = plans.reduce((best, plan) => (plan.cost < best.cost ? plan : best));
    addStep(work, kind, 'middle', text, [cube.pieces[id]]);
    return;
  }
  // Every edge we need is stuck in the middle layer, so one has to come out first.
  const turns = waiting.map((piece) => ({ piece, whole: turnThatBrings(WHOLE_TURNS, piece.position, FRONT_RIGHT) }));
  const { piece, whole } = turns.find((each) => each.whole === '') ?? turns[0];
  if (whole) addStep(work, 'bringStuck', 'middle', whole, [piece]);
  else addStep(work, 'edgeRescue', 'middle', SEQUENCES.slideRight, [piece]);
}

function planSlide(piece, centres) {
  const { id, position, stickers } = piece;
  const outside = stickers.find((colour) => !same(pointsTo(piece, colour), UP));
  const top = stickers.find((colour) => colour !== outside);
  const whole = turnThatBrings(WHOLE_TURNS, centres[outside], IN_FRONT);
  const above = turnThatBrings(TOP_TURNS, position, centres[outside]);
  const cost = (whole ? 0.5 : 0) + { '': 0, U: 1, "U'": 1, U2: 2 }[above];
  if (whole) return { id, cost, kind: 'bringCentre', text: whole };
  if (above) return { id, cost, kind: 'edgeAbove', text: above };
  const isRight = same(centres[top], [1, 0, 0]);
  return { id, cost, kind: isRight ? 'slideRight' : 'slideLeft', text: SEQUENCES[isRight ? 'slideRight' : 'slideLeft'] };
}

// ---- Stage 5: the yellow cross ----

function addSandwichStep(work) {
  const { cube } = work;
  const isUp = (piece) => same(pointsTo(piece, YELLOW), UP);
  const ready = (each) => get(each, YELLOW_EDGES).filter(isUp).map(({ position: [x, , z] }) => `${Math.sign(x)},${Math.sign(z)}`).sort().join(' ');
  const edges = get(cube, YELLOW_EDGES);
  if (edges.filter(isUp).length === 0) { addStep(work, 'sandwichAnywhere', 'yellowCross', SEQUENCES.sandwich, edges); return; }
  const wanted = ['-1,0 1,0', '-1,0 0,-1']; // A line from left to right, or a corner shape at the back left.
  const turn = TOP_TURNS.find((text) => wanted.includes(ready(after(cube, text))));
  const isLine = ready(after(cube, turn)) === wanted[0];
  if (turn) addStep(work, isLine ? 'sandwichStartLine' : 'sandwichStartHook', 'yellowCross', turn, edges.filter(isUp));
  else addStep(work, 'sandwich', 'yellowCross', SEQUENCES.sandwich, edges);
}

// ---- Stages 7 and 8: the last corners, and the last edges ----

function lineUpCorners(work, corners) {
  const turn = TOP_TURNS.find((text) => areHome(after(work.cube, text), YELLOW_CORNERS));
  addStep(work, 'lineUp', 'lastCorners', turn, corners);
}

function addCarouselStep(work) {
  const { cube } = work;
  const centres = readCentres(cube);
  const edges = get(cube, YELLOW_EDGES);
  const home = edges.find((piece) => isHome(piece, centres));
  const whole = home ? turnThatBrings(WHOLE_TURNS, home.position, BACK) : '';
  if (whole) addStep(work, 'carouselStart', 'lastEdges', whole, [home]);
  else addStep(work, home ? 'carousel' : 'carouselAnywhere', 'lastEdges', SEQUENCES.carousel, edges);
}

