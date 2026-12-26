// Turns written moves like "R U R' U'" into move objects, and back again.
//
//   R L U D F B   turn one outside face clockwise
//   Rw            turn the two outside layers together ("wide")
//   3Rw           turn the three outside layers together
//   2R            turn only the second layer in from the right
//   2-3R          turn only the second and third layers in from the right
//   M E S         turn the middle layer (3x3, 5x5...). M follows L, E follows D, S follows F
//   x y z         turn the whole cube. x follows R, y follows U, z follows F
//
//   Add ' to go anticlockwise. Add 2 for a half turn.

import { FACES } from './faces.js';
import { createMove, layerNumbers } from './move.js';

const FOLLOWS = { M: 'L', E: 'D', S: 'F', x: 'R', y: 'U', z: 'F' };
const WHOLE_CUBE = { x: 'x', y: 'y', z: 'z' };
const MIDDLE_FOR_AXIS = { x: 'M', y: 'E', z: 'S' };
const POSITIVE_FACE = { x: 'R', y: 'U', z: 'F' };
const NEGATIVE_FACE = { x: 'L', y: 'D', z: 'B' };

const MOVE_PATTERN = /^(?:(\d+)(?:-(\d+))?)?([URFDLB])(w?)(2?)('?)$/;
const SPECIAL_PATTERN = /^([MESxyz])(2?)('?)$/;

/** Turn one written move, such as "Rw2", into a move object. */
export function parseMove(text, size) {
  const tidy = text.trim().replace(/[’‘′`]/g, "'");

  const special = SPECIAL_PATTERN.exec(tidy);
  if (special) return parseSpecial(special, size);

  const match = MOVE_PATTERN.exec(tidy);
  if (!match) throw new Error(`"${text}" is not a move I know. Try something like R, U' or F2.`);

  const [, first, last, face, wide, half, prime] = match;
  const [from, to] = findDepths({ first, last, wide, text, size });
  return buildMove(size, face, from, to, half, prime);
}

/** Turn a line of moves, separated by spaces, into a list. */
export function parseMoves(text, size) {
  return text.split(/\s+/).filter(Boolean).map((word) => parseMove(word, size));
}

/** Write a move in standard notation. */
export function moveToText(move, size) {
  const { face, name } = nameLayers(move, size);
  // Clockwise means clockwise when you look at that face from outside.
  const clockwise = move.direction === -FACES[face].sign;
  if (move.turns === 2) return `${name}2`;
  return clockwise ? name : `${name}'`;
}

export function movesToText(moves, size) {
  return moves.map((move) => moveToText(move, size)).join(' ');
}

function parseSpecial([text, letter, half, prime], size) {
  const face = FOLLOWS[letter];
  if (WHOLE_CUBE[letter]) return buildMove(size, face, 1, size, half, prime);
  if (size % 2 === 0) {
    throw new Error(`"${text}" turns the one middle layer, but a size ${size} cube does not have one.`);
  }
  const middle = (size + 1) / 2;
  return buildMove(size, face, middle, middle, half, prime);
}

// Depth 1 is the outside layer, depth 2 is the next one in, and so on.
function findDepths({ first, last, wide, text, size }) {
  let from = 1;
  let to = 1;
  if (wide) {
    if (last) throw new Error(`"${text}" mixes two ways of writing a move. Try 3Rw or 2-3R.`);
    to = first ? Number(first) : 2;
    if (to < 2) throw new Error(`"${text}" needs at least two layers to be a wide move.`);
  } else if (first) {
    from = Number(first);
    to = last ? Number(last) : from;
    if (from < 2 || to < from) throw new Error(`"${text}" should count layers inwards, starting from 2.`);
  }
  if (to >= size) throw new Error(`"${text}" needs more layers than a size ${size} cube has.`);
  return [from, to];
}

function buildMove(size, face, from, to, half, prime) {
  const { axis, sign } = FACES[face];
  const layers = [];
  for (let depth = from; depth <= to; depth += 1) layers.push(sign * (size + 1 - 2 * depth));
  return createMove(size, {
    axis,
    layers,
    direction: prime ? sign : -sign,
    turns: half ? 2 : 1,
  });
}

function nameLayers({ axis, layers }, size) {
  const outside = size - 1;
  const lowest = layers[0];
  const highest = layers[layers.length - 1];

  if (layers.length === size) return { face: POSITIVE_FACE[axis], name: axis };
  if (layers.length === 1 && lowest === 0) {
    const name = MIDDLE_FOR_AXIS[axis];
    return { face: FOLLOWS[name], name };
  }

  // Name the move after whichever outside face is closer.
  const fromPlusSide = outside - highest <= lowest + outside;
  const face = fromPlusSide ? POSITIVE_FACE[axis] : NEGATIVE_FACE[axis];
  const from = (fromPlusSide ? outside - highest : lowest + outside) / 2 + 1;
  const to = from + layers.length - 1;

  if (from === to) return { face, name: from === 1 ? face : `${from}${face}` };
  if (from === 1) return { face, name: `${to === 2 ? '' : to}${face}w` };
  return { face, name: `${from}-${to}${face}` };
}
