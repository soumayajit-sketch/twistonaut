// Makes the starting cube for each level. Every puzzle is a list of real
// turns from a solved cube, so it can always be solved.

import { Cube } from '../engine/cube.js';
import { movesToText, parseMoves } from '../engine/notation.js';
import { pickRandom } from '../engine/random.js';
import { createScramble } from '../engine/scramble.js';
import { methodFor } from '../solver/methods.js';
import { countTurns } from './find-plan.js';

const CHOICES = { 2: 9, 3: 9, 4: 5 }; // A 4x4 takes longer to solve, and she should not have to wait.
const HARDER = { easy: -1, normal: 0, challenge: 1 };

/** A cube that needs exactly this many turns, or one more or fewer by difficulty. */
export function turnsAway(count, size = 2) {
  return (difficulty, random) => {
    const length = Math.max(1, count + HARDER[difficulty]);
    // For a single turn we use sides that she can see.
    if (length === 1) return parseMoves(pickRandom(['U', "U'", 'R', "R'", 'F', "F'"], random), 2);
    for (;;) {
      const moves = createScramble(size, { length, random });
      if (methodFor(size).findShort(new Cube(size).turnAll(moves)).split(' ').length === length) return moves;
    }
  };
}

/**
 * A cube that is partly solved already. `isReady` says when it is solved
 * enough to start, and `isDone` is the goal of the level. We make several and
 * pick a short, middling or long one.
 *
 * `prepare` gives the steps up to the start and `solve` the steps to the goal,
 * if the usual method is not the right way there. `scramble` mixes the cube.
 */
export function partlySolved({
  size = 2, isReady, isDone, isTooEasy = isDone, solve = methodFor(size).solve, prepare = (cube) => methodFor(size).solve(cube, isReady),
  scramble: mix = (random) => createScramble(size, { random }),
}) {
  const hold = parseMoves(size === 3 ? 'z2' : '', size); // {white} at the bottom, as in the lessons.
  const choices = CHOICES[size];
  return (difficulty, random) => {
    const puzzles = [];
    while (puzzles.length < choices) {
      const scramble = [...hold, ...mix(random)];
      const cube = new Cube(size).turnAll(scramble);
      const moves = prepare(cube).flatMap((step) => step.moves);
      cube.turnAll(moves);
      if (isDone(cube) || isTooEasy(cube)) continue;
      puzzles.push({ moves: [...scramble, ...moves], length: countTurns(solve(cube, isDone), size) });
    }
    puzzles.sort((a, b) => a.length - b.length);
    return puzzles[{ easy: 0, normal: Math.floor(choices / 2), challenge: choices - 1 }[difficulty]].moves;
  };
}

/**
 * Mixes a 4x4 with outside layers only, so its centres and edges stay whole.
 * `oddCase` is a sequence for a cube that no 3x3 can show.
 */
export const mixedLikeSmall = (oddCase) => (random) => (
  [...parseMoves(oddCase, 4), ...parseMoves(movesToText(createScramble(3, { random }), 3), 4)]);
