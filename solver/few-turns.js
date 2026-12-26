// Solves a cube that is only a few turns away, by simply trying every way. It
// always finds the shortest one, and it needs no big tables.

import { invertMove } from '../engine/move.js';
import { parseMove } from '../engine/notation.js';

export const FEW = 3; // Each turn more would take about fifteen times as long.
const NAMES = ['U', 'R', 'F', 'D', 'L', 'B'].flatMap((face) => ['', "'", '2'].map((ending) => face + ending));

/** The moves as text, or null if the cube is more than FEW turns away. */
export function findFewTurns(cube, most = FEW) {
  const moves = NAMES.map((name) => ({ name, move: parseMove(name, cube.size) }));
  const work = cube.clone();
  const way = [];
  const search = (left) => {
    if (left === 0) return work.isSolved();
    for (const { name, move } of moves) {
      const last = way.at(-1);
      if (last && last.move.axis === move.axis && String(last.move.layers) === String(move.layers)) continue;
      work.turn(move);
      way.push({ name, move });
      if (search(left - 1)) return true;
      way.pop();
      work.turn(invertMove(move));
    }
    return false;
  };
  for (let length = 0; length <= most; length += 1) if (search(length)) return way.map(({ name }) => name).join(' ');
  return null;
}
