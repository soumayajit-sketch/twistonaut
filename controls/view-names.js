// Move names always follow what she sees: U is whichever face is on top now,
// and F is whichever faces her. The engine's directions never change, so this
// file translates between "what she sees" and "what the engine knows".
//
// `names` is a small dictionary. { U: 'D', F: 'B', ... } means that the face
// on top right now is the one the engine calls D, and so on.

import { AXIS_NUMBER, FACES, FACE_NAMES, faceFromDirection } from '../engine/faces.js';

// Near a tie the names would flicker, so the old name wins unless the new one
// is clearly better.
const CLEARLY_BETTER = 0.06;

// Which seen face each axis of a move belongs to.
const SEEN_FACE = { x: 'R', y: 'U', z: 'F' };

/** `up` and `towards` are screen directions, measured in the engine's x, y, z. */
export function findViewNames({ up, towards }, before = null) {
  const F = bestFace(FACE_NAMES, towards, before?.F);
  const sides = FACE_NAMES.filter((face) => FACES[face].axis !== FACES[F].axis);
  const U = bestFace(sides, up, before?.U);
  return namesFrom(U, F);
}

/** The whole dictionary, from the faces on top and in front. */
export function namesFrom(U, F) {
  const R = faceFromDirection(cross(FACES[U].normal, FACES[F].normal));
  return { U, R, F, D: opposite(U), L: opposite(R), B: opposite(F) };
}

/** All 24 ways to hold a cube. */
export const ALL_VIEWS = FACE_NAMES.flatMap((U) => FACE_NAMES
  .filter((F) => FACES[F].axis !== FACES[U].axis).map((F) => namesFrom(U, F)));

/** Turn a move she sees into the engine's move. */
export function toEngineMove(move, names) {
  const { axis, sign } = FACES[names[SEEN_FACE[move.axis]]];
  return faceMoveAlong(move, axis, sign);
}

/** Turn an engine move into the move she sees. */
export function toSeenMove(move, names) {
  const axis = ['x', 'y', 'z'].find((name) => FACES[names[SEEN_FACE[name]]].axis === move.axis);
  return faceMoveAlong(move, axis, FACES[names[SEEN_FACE[axis]]].sign);
}

function faceMoveAlong(move, axis, sign) {
  const layers = move.layers.map((layer) => (layer * sign) || 0).sort((a, b) => a - b);
  return { ...move, axis, layers, direction: move.direction * sign };
}

function bestFace(faces, direction, before) {
  const score = (face) => dot(FACES[face].normal, direction);
  const best = faces.reduce((a, b) => (score(b) > score(a) ? b : a));
  const canKeep = faces.includes(before) && score(best) - score(before) < CLEARLY_BETTER;
  return canKeep ? before : best;
}

function opposite(face) {
  const { axis, sign } = FACES[face];
  return FACE_NAMES.find((name) => FACES[name].axis === axis && FACES[name].sign === -sign);
}

function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/** The direction at right angles to two others. */
export function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
    .map((value) => value || 0);
}

/** An axis letter as a direction. 'y' gives [0, 1, 0]. */
export function axisDirection(axis) {
  return [0, 1, 2].map((i) => (i === AXIS_NUMBER[axis] ? 1 : 0));
}
