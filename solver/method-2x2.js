// Solves a 2x2 the way she learns it, one stage at a time:
//
//   1. Build the white layer at the bottom, corner by corner, with the "twist".
//   2. Turn the yellow stickers to the top with the "sunny" sequence.
//   3. Move the last corners into place with the "swap" sequence.
//
// It is not the shortest way. It is a way she can understand and remember.
//
// Every answer is a list of steps: { kind, stage, moves, focus }. `focus` holds
// the ids of the pieces to look at. Moves are for a cube held as she sees it.
//
// A corner's orientation says how it has been turned since the start. When
// two corners have the same orientation, they fit together.

import { movesToText, parseMoves } from '../engine/notation.js';
import { applyOrientation } from '../engine/rotation.js';
import {
  TOP_TURNS, TO_BOTTOM, WHITE, WHOLE_TURNS, YELLOW, addStep, addSunnyStep, addSwapStep, after, pointsTo, same, sameWay,
  turnThatBrings, workStepByStep,
} from './method-tools.js';
import { SEQUENCES } from './sequences.js';

const FRONT_RIGHT_GAP = [1, -1, 1];
const FRONT_RIGHT_TOP = [1, 1, 1];
const whiteCorners = (cube) => cube.pieces.filter((piece) => piece.stickers.includes(WHITE));
const yellowCorners = (cube) => cube.pieces.filter((piece) => piece.stickers.includes(YELLOW));

/** The biggest group of white corners that already fit together. */
export function fittingWhiteCorners(cube) {
  const corners = whiteCorners(cube);
  const groups = corners.map(({ orientation }) => corners.filter((other) => sameWay(other.orientation, orientation)));
  const score = (group) => group.length + (same(pointsTo(group[0], WHITE), [0, -1, 0]) ? 0.5 : 0);
  return groups.reduce((best, group) => (score(group) > score(best) ? group : best));
}

export function hasWhiteLayer(cube) {
  const [first, ...others] = whiteCorners(cube);
  return others.every(({ orientation }) => sameWay(orientation, first.orientation));
}

export function hasYellowTop(cube) {
  if (!hasWhiteLayer(cube)) return false;
  const top = pointsTo(whiteCorners(cube)[0], WHITE).map((value) => -value || 0);
  return yellowCorners(cube).every((piece) => same(pointsTo(piece, YELLOW), top));
}

/** Solve until `isDone` says so. With a `limit` it stops after about that many turns. */
export function solveByMethod(cube, isDone = (each) => each.isSolved(), limit = Infinity) {
  return workStepByStep(cube, { isDone, limit, addNextStep });
}

function addNextStep(work) {
  const { cube } = work;
  const fitting = fittingWhiteCorners(cube);
  const hold = TO_BOTTOM[pointsTo(fitting[0], WHITE)];
  if (hold) addStep(work, 'hold', 'white', hold, fitting);
  else if (fitting.length < 4) addCornerStep(work, fitting);
  else if (!hasYellowTop(cube)) addSunnyStep(work, 'yellow', SEQUENCES.sunny);
  else addSwapStep(work, 'last', SEQUENCES.swap, (corners) => lineUpTop(work, corners));
}

// ---- Stage 1: the white layer ----

function addCornerStep(work, fitting) {
  const missing = whiteCorners(work.cube).filter((piece) => !fitting.includes(piece));
  const plans = missing.map((piece) => planCorner(work.cube, piece.id, fitting[0].id));
  const [kind, text, id] = plans.reduce((best, plan) => (plan.cost < best.cost ? plan : best)).next;
  addStep(work, kind, 'white', text, [work.cube.pieces[id]]);
}

/** What to do next for one corner, and about how many turns it will take. */
function planCorner(cube, id, fittingId) {
  const corner = cube.pieces[id];
  const goal = cube.pieces[fittingId].orientation; // It must end up turned just like its friends.
  const gap = applyOrientation(goal, corner.home);
  const isOnTop = corner.position[1] === 1;

  // Bring the gap to the front right, or the corner itself if it is stuck below.
  const whole = turnThatBrings(WHOLE_TURNS, isOnTop ? gap : corner.position, FRONT_RIGHT_GAP);
  const held = after(cube, whole);
  const above = isOnTop ? turnThatBrings(TOP_TURNS, held.pieces[id].position, FRONT_RIGHT_TOP) : '';
  held.turnAll(parseMoves(above, 2));

  const isInOwnGap = same(corner.position, gap);
  const twists = isOnTop || isInOwnGap ? countTwists(held, id, fittingId) : 4;
  const cost = twists * 4 + (whole ? 0.5 : 0) + (above ? 1 : 0);
  if (whole) return { cost, next: ['bringGap', whole, id] };
  if (above) return { cost, next: ['aboveGap', above, id] };
  return { cost, next: [isOnTop || isInOwnGap ? 'twist' : 'rescue', SEQUENCES.twist, id] };
}

function countTwists(held, id, fittingId) {
  const cube = held.clone();
  const twist = parseMoves(SEQUENCES.twist, 2);
  let count = 0;
  while (!sameWay(cube.pieces[id].orientation, cube.pieces[fittingId].orientation)) {
    cube.turnAll(twist);
    count += 1;
    if (count > 6) return 6;
  }
  return count;
}

// ---- Stage 3: the last corners ----

function lineUpTop(work, corners) {
  const turn = TOP_TURNS.find((text) => after(work.cube, text).isSolved());
  addStep(work, 'finish', 'last', turn, corners);
}

export const STAGES = [
  { name: 'white', isDone: hasWhiteLayer },
  { name: 'yellow', isDone: hasYellowTop },
  { name: 'last', isDone: (cube) => cube.isSolved() },
];

export function stepToText(step) {
  return movesToText(step.moves, 2);
}
