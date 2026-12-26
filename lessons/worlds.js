// All the worlds in order. Every level gets to know its world, its number and
// its cube size here, so the world files do not have to repeat them. A level
// can still have a size of its own.
//
// `label` is what a world is called in front of a level number, and `tab` is
// its button on the map. `after` is the world that opens it.

import { MY_LEVELS } from '../builder/level-list.js';
import { DAILY_LEVELS } from './daily-levels.js';
import { world1 } from './world-1.js';
import { world2 } from './world-2.js';
import { world3 } from './world-3.js';
import { worldWords } from './world-words.js';

const ORDER = [
  { ...world1, label: 'World 1', tab: 'World 1: 2×2', title: 'World 1: Spark' },
  { ...world2, label: 'World 2', tab: 'World 2: 3×3', title: 'World 2: Explorer', after: 'World 1' },
  { ...world3, label: 'World 3', tab: 'World 3: 4×4', title: 'World 3: Master', after: 'World 2' },
  { ...worldWords, label: 'Word Cube', tab: 'Word Cube', title: 'Word Cube', after: 'World 2' },
];

/** The level that has to be done first: the one before, or the last one of the world before. */
function opensAfter(world, n) {
  if (n > 0) return world.levels[n - 1].id;
  return ORDER.find(({ label }) => label === world.after)?.levels.at(-1).id ?? null;
}

export const WORLDS = ORDER.map((world) => ({
  ...world,
  levels: world.levels.map((level, n) => ({
    size: world.size, ...level, world: world.label, number: n + 1, opensAfter: opensAfter(world, n),
  })),
}));

/** One long list, in the order of the map. */
export const ALL_LEVELS = WORLDS.flatMap(({ levels }) => levels);

/** Daily puzzles and her own levels can be found here too, although they are not on the map. */
export const findLevel = (id) => [...ALL_LEVELS, ...DAILY_LEVELS, ...MY_LEVELS].find((level) => level.id === id) ?? null;

/** "World 2, level 3", "Word Cube, level 1", "Daily puzzle" or "My own level". */
export const placeOfLevel = ({ world, number }) => (number ? `${world}, level ${number}` : world);
