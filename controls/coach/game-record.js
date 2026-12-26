// What we keep about every game she plays:
//
//   { id, version, finishedAt, type, level, size, difficulty, isTimed, result, scramble,
//     events, hasTimes, turns, milliseconds, showsTime, help, stars, words, test, skills }
//
//   finishedAt  milliseconds since 1970, which is how computers count time
//   type        'level' or 'free'
//   isTimed     true only for a test with a time limit, or against her own average
//   result      'solved', or 'stopped' if she left it for a new puzzle
//   showsTime   false if she hides the timer. Then we do not talk about time
//   words       on the Word Cube: the task (see words/word-task.js). Otherwise null
//   test        in the Time Challenge: { kind, limit, set, round, rounds }. Otherwise null.
//               `limit` is in milliseconds, or null in a warm-up. All puzzles of one
//               Pressure Test have the same `set`. See challenge/test-run.js
//   events      every turn and hint (see recording.js), so the game can be replayed
//
// When the shape changes, raise RECORD_VERSION and add a step to UPGRADES that
// turns the old shape into the new one. Her old games must always open.

import { movesToText, parseMoves } from '../engine/notation.js';
import { WordTask } from '../words/word-task.js';
import { analyse } from './analyse.js';
import { Recording } from './recording.js';
import { scoreSkills } from './skill-rules.js';

export const RECORD_VERSION = 3;
const UPGRADES = {
  1: (game) => ({ ...game, version: 2, words: null }), // Stage 7 added the Word Cube.
  2: (game) => ({ ...game, version: 3, test: null }), // Stage 8 added the Time Challenge.
};

export function makeGameRecord({ puzzle, run = null, result, showsTime, finishedAt = Date.now(), id = createId() }) {
  const { session, recording } = puzzle;
  const { size } = session.cube;
  const game = {
    id,
    version: RECORD_VERSION,
    finishedAt,
    type: run ? 'level' : 'free',
    level: run?.level.id ?? null,
    size,
    difficulty: run?.difficulty ?? 'normal',
    isTimed: Boolean(run?.test?.limit),
    result,
    scramble: movesToText(session.scramble, size),
    ...recording.toSaveData(),
    turns: puzzle.solvedTurns ?? puzzle.turns,
    milliseconds: Math.round(puzzle.clock.milliseconds),
    showsTime: showsTime && recording.hasTimes,
    help: recording.countHelp(),
    stars: result === 'solved' && !run?.test ? run?.stars ?? null : null,
    words: run?.words?.toSaveData() ?? null,
    test: run?.test ?? null,
    skills: {},
  };
  return { ...game, skills: scoreSkills(analyse(game), game) };
}

/** Bring a saved game up to date and check it. Returns null if it is damaged. */
export function readGameRecord(saved, upgrades = UPGRADES, newest = RECORD_VERSION) {
  try {
    let game = saved;
    while (game.version < newest) game = upgrades[game.version](game);
    const numbers = [game.finishedAt, game.size, game.turns, game.milliseconds];
    const isWhole = game.version === newest && typeof game.id === 'string' && numbers.every(Number.isFinite)
      && ['solved', 'stopped'].includes(game.result) && typeof game.scramble === 'string'
      && isWholeTest(game.test) && Object.values(game.help).every(Number.isInteger) && Boolean(game.skills);
    if (!isWhole) return null;
    // These stop with an error if something is damaged.
    parseMoves(game.scramble, game.size);
    Recording.fromSaveData(game, game.size);
    if (game.words !== null) WordTask.fromSaveData(game.words);
    return game;
  } catch {
    return null;
  }
}

const isWholeTest = (test) => test === null || (typeof test.kind === 'string' && typeof test.set === 'string'
  && (test.limit === null || test.limit > 0) && Number.isInteger(test.round) && Number.isInteger(test.rounds));

/** A long random name, so that games from two computers never get mixed up. */
export function createId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
