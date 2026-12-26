// The daily puzzles. Each day of the week has a small puzzle of its own, only a
// few turns away from solved. With hints, everybody can finish every one.
//
// They work like the levels on the map, but they are not part of a world.

import { turnsAway } from './make-puzzle.js';

const SUNDAY_FIRST = [
  { size: 3, turns: 2 }, // Sunday
  { size: 2, turns: 2 }, // Monday
  { size: 2, turns: 3 },
  { size: 3, turns: 2 },
  { size: 2, turns: 4 },
  { size: 3, turns: 3 },
  { size: 2, turns: 5 }, // Saturday
];

export const DAILY_LEVELS = SUNDAY_FIRST.map(({ size, turns }, i) => ({
  id: `daily-${i + 1}`,
  world: 'Daily puzzle',
  title: `${turns} turns on the ${size}×${size}`,
  goal: `Solve the cube, only ${turns} turns away`,
  size,
  turns,
  hints: 'shortest',
  isDaily: true,
  isDone: (cube) => cube.isSolved(),
  makePuzzle: turnsAway(turns, size),
}));
