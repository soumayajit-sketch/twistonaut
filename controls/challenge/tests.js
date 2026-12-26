// The Time Challenge: which cubes, which puzzles, and the five kinds of test.
// Every puzzle comes from a level, so a timed game and a calm game of the same
// level can be compared.

import { findLevel } from '../lessons/worlds.js';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

/**
 * `firstLimit` is the time she gets while we do not know her yet. `isShort`
 * puzzles are for the Pressure Test and `isWhole` ones for the Champion Test.
 */
const CUBES = [
  {
    id: '2', name: '2×2',
    puzzles: [
      { level: 'spark-4', name: 'Three turns', firstLimit: 45 * SECOND, isShort: true },
      { level: 'spark-5', name: 'One corner home', firstLimit: MINUTE, isShort: true },
      { level: 'spark-7', name: 'One layer', firstLimit: 3 * MINUTE },
      { level: 'spark-8', name: 'The {yellow} top', firstLimit: 2.5 * MINUTE },
      { level: 'spark-10', name: 'The whole cube', firstLimit: 6 * MINUTE, isWhole: true },
    ],
  },
  {
    id: '3', name: '3×3',
    puzzles: [
      { level: 'explorer-2', name: 'The daisy', firstLimit: 2 * MINUTE, isShort: true },
      { level: 'explorer-6', name: 'The {yellow} cross', firstLimit: 1.5 * MINUTE, isShort: true },
      { level: 'explorer-4', name: 'The {white} corners', firstLimit: 4 * MINUTE },
      { level: 'explorer-5', name: 'The middle layer', firstLimit: 4 * MINUTE },
      { level: 'explorer-10', name: 'The whole cube', firstLimit: 15 * MINUTE, isWhole: true },
    ],
  },
  {
    id: '4', name: '4×4',
    puzzles: [
      { level: 'master-2', name: 'The {white} centre', firstLimit: 2.5 * MINUTE, isShort: true },
      { level: 'master-3', name: 'The {yellow} centre', firstLimit: 3 * MINUTE, isShort: true },
      { level: 'master-4', name: 'The other four centres', firstLimit: 7 * MINUTE },
      { level: 'master-5', name: 'Twin edges', firstLimit: 10 * MINUTE },
      { level: 'master-6', name: 'The last twins', firstLimit: 3 * MINUTE },
      { level: 'master-10', name: 'The whole cube', firstLimit: 40 * MINUTE, isWhole: true },
    ],
  },
  {
    id: 'words', name: 'Word Cube',
    puzzles: [
      { level: 'words-1', name: 'One word', firstLimit: 1.5 * MINUTE, isShort: true },
      { level: 'words-3', name: 'One sentence', firstLimit: 2 * MINUTE },
      { level: 'words-6', name: 'One long word', firstLimit: 2 * MINUTE, isShort: true },
      { level: 'words-7', name: 'One long sentence', firstLimit: 2.5 * MINUTE },
      { level: 'words-4', name: 'A whole story', firstLimit: 6 * MINUTE, isWhole: true },
    ],
  },
];

export const CHALLENGE_CUBES = CUBES.map((cube) => ({
  ...cube, puzzles: cube.puzzles.map((puzzle) => ({ ...puzzle, level: findLevel(puzzle.level) })),
}));

/**
 *   clock    'quiet' (only counts), 'average' (counts, and knows her average) or 'countdown'
 *   shares   the Pressure Test has several puzzles, each with a smaller share of the time
 */
export const TESTS = [
  { id: 'warmUp', name: 'Warm-up', about: 'No limit. Only a quiet clock.', clock: 'quiet', fits: () => true, shares: [1] },
  { id: 'beatYourself', name: 'Beat Yourself', about: 'Be a little faster than your own average.', clock: 'average', fits: () => true, shares: [1] },
  { id: 'beatClock', name: 'Beat the Clock', about: 'One skill, before the time is up.', clock: 'countdown', fits: ({ isWhole }) => !isWhole, shares: [1] },
  { id: 'pressure', name: 'Pressure Test', about: 'Four short puzzles, with less time for each.', clock: 'countdown', fits: ({ isShort }) => Boolean(isShort), shares: [1, 0.9, 0.8, 0.7] },
  { id: 'champion', name: 'Champion Test', about: 'The whole thing, against the clock.', clock: 'countdown', fits: ({ isWhole }) => Boolean(isWhole), shares: [1] },
];

export const findTest = (id) => TESTS.find((test) => test.id === id) ?? null;

export const puzzlesFor = (test, cube) => cube.puzzles.filter(test.fits);

/** The Time Challenge opens after the first boss. */
export const FIRST_BOSS = 'spark-10';
export const isChallengeOpen = (progress) => progress.playAnything || progress.isDone(FIRST_BOSS);

/** She meets a puzzle calmly first, and only then with a clock. */
export const isPuzzleOpen = (progress, { level }) => progress.playAnything || progress.isDone(level.id);
