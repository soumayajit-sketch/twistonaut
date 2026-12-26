// Writes a list of her turns the way she saw them.
//
// She can roll the cube on screen at any moment, and then "R" is another layer
// of the engine. Here every roll becomes a turn of the whole cube, so that a
// replay shows the same cube and the same letters that she saw.

import { toSeenMove } from '../controls/view-names.js';
import { Cube } from '../engine/cube.js';
import { parseMoves } from '../engine/notation.js';

const SINGLE = ['x', "x'", 'x2', 'y', "y'", 'y2', 'z', "z'", 'z2'];
const ROLLS = ['', ...SINGLE, ...SINGLE.flatMap((a) => SINGLE.map((b) => `${a} ${b}`))];
const known = new Map();

/** The whole-cube turns that take one view to another, as text. */
export function rollBetween(from, to) {
  const key = from.U + from.F + to.U + to.F;
  if (!known.has(key)) {
    const goal = new Cube(2).seenWith(to);
    known.set(key, ROLLS.find((text) => new Cube(2).seenWith(from).turnAll(parseMoves(text, 2)).equals(goal)));
  }
  return known.get(key);
}

/** Each entry needs a `move` and the `names` she saw. Rolls are marked with `isRoll`. */
export function toSeenSteps(entries, size) {
  let names = entries[0]?.names;
  return entries.flatMap((entry) => {
    const rolls = parseMoves(rollBetween(names, entry.names), size)
      .map((move) => ({ ...entry, move, isRoll: true, by: 'her' }));
    names = entry.names;
    return [...rolls, { ...entry, move: toSeenMove(entry.move, names) }];
  });
}

