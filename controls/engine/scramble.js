// Mixes up a cube using real moves only, so every scramble can be solved.

import { Cube } from './cube.js';
import { FACES, FACE_NAMES } from './faces.js';
import { parseMove } from './notation.js';
import { pickRandom } from './random.js';

const USUAL_LENGTH = { 2: 11, 3: 25, 4: 45 };
const ENDINGS = ['', "'", '2'];

/** Make a list of scramble moves. Easy levels can ask for a short `length`. */
export function createScramble(size, { length = usualLength(size), random = Math.random } = {}) {
  if (!Number.isInteger(length) || length < 1) throw new Error('A scramble needs at least 1 move.');
  let moves;
  do {
    moves = pickMoves(size, length, random);
  } while (new Cube(size).turnAll(moves).isSolved());
  return moves;
}

function usualLength(size) {
  return USUAL_LENGTH[size] ?? size * 12;
}

function pickMoves(size, length, random) {
  const choices = turnChoices(size);
  const moves = [];
  let usedOnThisAxis = [];
  let axis = null;

  while (moves.length < length) {
    const choice = pickRandom(choices, random);
    // R then L then R could cancel out, so while we stay on one axis each
    // kind of turn is used only once.
    if (choice.axis !== axis) usedOnThisAxis = [];
    if (usedOnThisAxis.includes(choice.name)) continue;

    axis = choice.axis;
    usedOnThisAxis.push(choice.name);
    moves.push(parseMove(choice.name + pickRandom(ENDINGS, random), size));
  }
  return moves;
}

// Turning one half of a cube looks the same as turning the other half the
// opposite way. So for an exact half we use only U, R and F, never D, L or B.
function turnChoices(size) {
  const choices = [];
  for (let depth = 1; depth <= size / 2; depth += 1) {
    const isExactHalf = depth * 2 === size;
    for (const face of FACE_NAMES) {
      const { axis, sign } = FACES[face];
      if (isExactHalf && sign < 0) continue;
      const name = depth === 1 ? face : `${depth === 2 ? '' : depth}${face}w`;
      choices.push({ name, axis });
    }
  }
  return choices;
}
