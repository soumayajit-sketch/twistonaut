// One try at a level on her own: the puzzle, the help she used, and her stars.

import { CubeSession } from '../engine/cube-session.js';
import { parseMoves } from '../engine/notation.js';
import { Puzzle } from '../engine/puzzle.js';
import { methodFor } from '../solver/methods.js';
import { countTurns } from './find-plan.js';
import { countStars, targetFor } from './stars.js';
import { findLevel } from './worlds.js';
import { WordTask } from '../words/word-task.js';
import { countWordTurns } from '../words/word-maker.js';

const DIFFICULTIES = ['easy', 'normal', 'challenge'];
const HELP = ['question', 'piece', 'arrow', 'move'];

export class LevelRun {
  /** `words` is the WordTask of a Word Cube level, and null everywhere else. */
  constructor(level, difficulty, puzzle, words = null) {
    Object.assign(this, { level, difficulty, puzzle, words });
    this.help = Object.fromEntries(HELP.map((name) => [name, 0]));
    this.hasWatched = false;
    this.test = null; // Set in the Time Challenge (see challenge/test-run.js).
    this.goal = words ? words.goal : level; // What the hints work towards.
    puzzle.isDone = this.goal.isDone;
    this.target = findTarget(level, puzzle.session, words);
  }

  /** `options` are { isReal } for the Word Cube. */
  static start(level, difficulty, random, options) {
    const puzzle = new Puzzle(level.size);
    const made = level.makePuzzle(difficulty, random, options);
    const { scramble, words } = level.hints === 'words' ? made : { scramble: made, words: null };
    puzzle.session = new CubeSession(level.size, scramble);
    return new LevelRun(level, difficulty, puzzle, words);
  }

  get stars() {
    const { target, help, hasWatched } = this;
    return countStars({ turns: this.puzzle.solvedTurns ?? this.puzzle.turns, target, help, hasWatched });
  }

  toSaveData() {
    const { level, difficulty, help, hasWatched, words } = this;
    return { level: level.id, difficulty, help, hasWatched, words: words?.toSaveData() ?? null, puzzle: this.puzzle.toSaveData() };
  }

  static fromSaveData(data) {
    const level = findLevel(data.level);
    if (!level?.makePuzzle || !DIFFICULTIES.includes(data.difficulty)) throw new Error('This saved level looks damaged.');
    const words = level.hints === 'words' ? WordTask.fromSaveData(data.words) : null;
    const run = new LevelRun(level, data.difficulty, Puzzle.fromSaveData(data.puzzle), words);
    if (run.puzzle.session.cube.size !== level.size) throw new Error('This saved level has another cube in it.');
    for (const name of HELP) if (Number.isInteger(data.help?.[name])) run.help[name] = Math.max(0, data.help[name]);
    run.hasWatched = data.hasWatched === true;
    return run;
  }
}

/** The target belongs to the starting cube, so her own turns never change it. */
function findTarget(level, session, words) {
  const { size } = level;
  // Her own moves, done backwards, always solve her own level.
  if (level.isMine && !words) return targetFor(countTurns([{ moves: session.scramble }], size), true);
  const cube = new CubeSession(size, session.scramble).cube;
  if (words) return targetFor(countWordTurns(new WordTask({ ...words, found: [] }), cube), false);
  const isShortest = level.hints === 'shortest';
  const steps = isShortest ? [{ moves: parseMoves(methodFor(size).findShort(cube), size) }] : level.steps(cube);
  return targetFor(countTurns(steps, size), isShortest);
}
