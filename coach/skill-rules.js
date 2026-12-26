// The rules for skills. They are the same for every game, and nothing in them
// is random. Change a number here and every new score follows it.
//
// In one game, each skill she used gets 0 to 100 points:
//
//   100 points
//   - up to 50   for extra turns, compared with Zib's step-by-step way
//   - up to 60   for help: a glowing piece 4, an arrow 12, a turn by Zib 6
//   - up to 30   for slips: 8 for each turn undone, circle, and so on
//
// "Words and sentences" is counted like this for a whole game on the Word Cube.
//
// Speed uses the average time for one turn, and "no hints" uses only help.
//
// "Working under time" is only for tests with a time limit. In time gives 70
// points, and up to 30 more for time that was left: half of it left gives them
// all. After the time it gives 50 or less: twice the time gives 25.
//
// The points become a level:    0 Starting   35 Growing   55 Confident   75 Strong   90 Expert
//
// Her level in a skill moves slowly, so one hard day never changes it:
//
//   - The first game gives a first level, Growing at the most.
//   - It goes up one step after 3 games in a row above it.
//   - It goes down one step after 3 games in a row below it.
//   - Easier practice and tiny puzzles can show Confident at the most, and never pull a level down.
//
// Levels belong to one cube size, because a 3x3 is another job than a 2x2. The
// Word Cube has levels of its own as well.

import { isInTime } from '../challenge/limits.js';

export const LEVELS = ['Starting', 'Growing', 'Confident', 'Strong', 'Expert'];
const FROM_POINTS = [0, 35, 55, 75, 90];
const STEADY = 3; // games in a row
const FIRST_LEVEL_LIMIT = 1; // Growing
const SMALL_PUZZLE = 8; // turns
const SMALL_LIMIT = 2; // Confident

export const SKILLS = {
  centres: 'Centres',
  pairs: 'Pairing edges',
  firstLayer: 'First layer',
  middleLayer: 'Middle pieces',
  lastLayer: 'Last layer',
  words: 'Words and sentences',
  sequences: 'Move sequences',
  savingMoves: 'Saving moves',
  noHints: 'Solving without hints',
  speed: 'Speed',
  underTime: 'Working under time',
};

/** The same names, for the middle of a sentence. */
export const SKILLS_IN_SENTENCES = {
  centres: 'the centres',
  pairs: 'pairing edges',
  firstLayer: 'the first layer',
  middleLayer: 'the middle pieces',
  lastLayer: 'the last layer',
  words: 'words and sentences',
  sequences: 'move sequences',
  savingMoves: 'saving moves',
  noHints: 'solving without hints',
  speed: 'speed',
  underTime: 'working under time',
};

/** The skills that belong to one part of a solve. */
export const SKILL_PARTS = { centres: 'centres', pairs: 'pairs', firstLayer: 'first', middleLayer: 'middle', lastLayer: 'last' };

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const levelFor = (points) => FROM_POINTS.findLastIndex((from) => points >= from);

function countPoints({ turns, plan, slips = 0, pieces = 0, arrows = 0, zibTurns = 0 }) {
  const extra = Math.max(0, turns - plan) / (plan + 2);
  const forTurns = Math.min(50, extra * 40);
  const forHelp = Math.min(60, pieces * 4 + arrows * 12 + zibTurns * 6);
  const forSlips = Math.min(30, slips * 8);
  return 100 - forTurns - forHelp - forSlips;
}

/**
 * The skills she used in one finished game: { firstLayer: { points, level, isCapped }, ... }.
 * A skill she did not use, or that Zib did for her, is left out.
 */
export function scoreSkills(analysis, game) {
  const { stages, slips, sequences, plan } = analysis;
  const { help, turns, milliseconds, showsTime, difficulty } = game;
  if (game.result !== 'solved' || help.move > turns / 2) return {};
  const points = {};

  for (const [skill, layer] of Object.entries(SKILL_PARTS)) {
    const mine = stages.filter(({ part }) => part === layer);
    const names = mine.map(({ name }) => name);
    const sum = (key) => mine.reduce((total, stage) => total + stage[key], 0);
    if (mine.length === 0 || sum('zibTurns') > sum('turns') / 2) continue;
    points[skill] = countPoints({
      turns: sum('turns'),
      plan: sum('plan'),
      arrows: sum('arrows'),
      zibTurns: sum('zibTurns'),
      slips: slips.filter(({ stage }) => names.includes(stage)).length,
    });
  }

  if (analysis.words) {
    points.words = countPoints({ turns, plan, slips: slips.length, pieces: help.piece, arrows: help.arrow, zibTurns: help.move });
  }
  const own = sequences.filter(({ isHelped }) => !isHelped);
  if (own.length > 0) {
    const good = own.filter(({ isWhole }) => isWhole).length - own.filter(({ isFromOtherSide }) => isFromOtherSide).length / 2;
    points.sequences = (100 * good) / sequences.length;
  }
  if (plan !== null) points.savingMoves = countPoints({ turns, plan, slips: slips.length });
  if (analysis.canHint) {
    const { question, piece, arrow, move, watch } = help;
    points.noHints = watch > 0 ? 10 : 100 - Math.min(90, question * 3 + piece * 6 + arrow * 15 + move * 10);
  }
  if (showsTime && milliseconds > 0 && turns >= SMALL_PUZZLE) {
    // 15 seconds a turn gives 0 points and 1.2 seconds gives 100. Halving the time always adds the same.
    points.speed = 100 * (Math.log(15 / (milliseconds / turns / 1000)) / Math.log(15 / 1.2));
  }

  if (game.isTimed) {
    const { limit } = game.test;
    points.underTime = isInTime(game) ? 70 + 60 * (1 - milliseconds / limit) : (50 * limit) / milliseconds;
  }

  const isSmallGame = difficulty === 'easy' || (plan ?? Infinity) < SMALL_PUZZLE;
  return Object.fromEntries(Object.entries(points).map(([skill, value]) => {
    const exact = Math.round(clamp(value, 0, 100));
    const isSmall = isSmallGame || (skill === 'sequences' && own.length < 2);
    const level = Math.min(levelFor(exact), isSmall ? SMALL_LIMIT : LEVELS.length - 1);
    return [skill, { points: exact, level, isSmall }];
  }));
}

/** Her level in every skill after these games, which must be in order, oldest first. */
export function findLevels(games) {
  const levels = {};
  const streaks = {}; // +2 means two games in a row above her level.
  for (const { skills } of games) {
    for (const [skill, { level, isSmall }] of Object.entries(skills)) {
      if (!SKILLS[skill]) continue;
      if (levels[skill] === undefined) {
        levels[skill] = Math.min(level, FIRST_LEVEL_LIMIT);
        streaks[skill] = 0;
        continue;
      }
      const step = Math.sign(level - levels[skill]);
      if (isSmall && step < 0) continue;
      const streak = Math.sign(streaks[skill]) === step ? streaks[skill] + step : step;
      const isSteady = Math.abs(streak) === STEADY;
      if (isSteady) levels[skill] += step;
      streaks[skill] = isSteady ? 0 : streak;
    }
  }
  return levels;
}
