// Checks a list of moves that somebody wrote, such as "R U R' U'".

import { Cube } from '../engine/cube.js';
import { parseMoves } from '../engine/notation.js';
import { SIZES_TO_PLAY } from './cube-list.js';
import { isText } from './checks.js';

const MOST_MOVES = 60;

/** Gives { moves, problem }. One of them is null. */
export function readMoves(text, size) {
  if (!SIZES_TO_PLAY.includes(size)) return no(`the size can be ${SIZES_TO_PLAY.join(', ')}, and it says ${JSON.stringify(size)}.`);
  if (!isText(text)) return no(`it needs moves, such as "R U R' U'".`);
  let moves;
  try {
    moves = parseMoves(text, size);
  } catch (problem) {
    return no(problem.message);
  }
  if (moves.length > MOST_MOVES) return no(`these are ${moves.length} moves. ${MOST_MOVES} is the most.`);
  return { moves, problem: null };
}

/** The same, for moves that should leave the cube mixed. */
export function readMixingMoves(text, size) {
  const { moves, problem } = readMoves(text, size);
  if (problem) return no(problem);
  return new Cube(size).turnAll(moves).isSolved() ? no('after these moves the cube is solved again, so there is nothing to see or to do.') : { moves, problem: null };
}

const no = (problem) => ({ moves: null, problem });
