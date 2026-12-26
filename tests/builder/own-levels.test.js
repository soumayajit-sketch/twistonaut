import { test, check, checkEqual } from '../mini-test.js';
import { MY_LEVELS, readLevels } from '../../builder/level-list.js';
import { analyse } from '../../coach/analyse.js';
import { makeGameRecord, readGameRecord } from '../../coach/game-record.js';
import { makeScorecard } from '../../coach/scorecard.js';
import { findNewBests } from '../../coach/bests.js';
import { CubeSession } from '../../engine/cube-session.js';
import { invertMoves } from '../../engine/move.js';
import { Puzzle } from '../../engine/puzzle.js';
import { createScramble } from '../../engine/scramble.js';
import { LevelRun } from '../../lessons/level-run.js';
import { Progress } from '../../lessons/progress.js';
import { ALL_LEVELS, findLevel, placeOfLevel } from '../../lessons/worlds.js';
import { countTowards } from '../../prizes/needs.js';
import { makeSave, readSave, upgradeSave } from '../../storage/save-format.js';

const NAMES = { U: 'U', D: 'D', L: 'L', R: 'R', F: 'F', B: 'B' };

function solve(puzzle, moves = invertMoves(puzzle.session.scramble)) {
  for (const move of moves) {
    puzzle.session.turn(move);
    puzzle.record({ kind: 'turn', move, by: 'her', names: NAMES });
  }
  return puzzle.checkSolved(NAMES);
}

test('Her own levels can be found, but they are not on the map', () => {
  check(MY_LEVELS.length > 0);
  for (const level of MY_LEVELS) {
    checkEqual(findLevel(level.id), level);
    check(!ALL_LEVELS.includes(level));
    checkEqual(placeOfLevel(level), 'My own level');
  }
});

test('Doing her moves backwards solves her level, for three stars', () => {
  for (const level of MY_LEVELS.filter(({ hints }) => hints === 'shortest')) {
    const run = LevelRun.start(level, 'normal');
    check(!run.puzzle.session.cube.isSolved());
    check(solve(run.puzzle));
    checkEqual(run.stars, 3);
    const again = LevelRun.fromSaveData(JSON.parse(JSON.stringify(run.toSaveData())));
    checkEqual([again.level.id, again.target], [level.id, run.target]);
  }
});

test('A sentence becomes a puzzle on the 3x3 or the 4x4', () => {
  const { list, problems } = readLevels([
    { name: 'Three', sentence: 'Robots love cubes.', meaning: 'What machines like.' },
    { name: 'Four', sentence: 'My robot loves cubes.', meaning: 'What a machine likes.' },
  ]);
  checkEqual(problems, []);
  checkEqual(list.map(({ size }) => size), [3, 4]);
  for (const level of list) {
    const { scramble, words } = level.makePuzzle('normal', Math.random);
    const { cube } = new CubeSession(level.size, scramble);
    check(!words.goal.isDone(cube, NAMES));
    cube.turnAll(invertMoves(scramble));
    check(words.goal.isDone(cube, NAMES) || words.lines.length === 1);
  }
});

test('A game of her own level is kept, even after she takes the level away', () => {
  const run = LevelRun.start(MY_LEVELS[0], 'normal');
  solve(run.puzzle);
  const game = makeGameRecord({ puzzle: run.puzzle, run, result: 'solved', showsTime: true });
  checkEqual(makeScorecard(analyse(game), game, [game]).nextStep.practice, null);
  const older = { ...game, level: 'my-level-from-long-ago', id: 'old' };
  checkEqual(readGameRecord(older).id, 'old');
  checkEqual(analyse({ ...older, events: [...older.events] }).stages.length, analyse(game).stages.length);
});

test('The 5x5 can be solved and kept, although Zib has no method for it', () => {
  const puzzle = new Puzzle(5);
  puzzle.session = new CubeSession(5, createScramble(5));
  check(solve(puzzle));
  const game = makeGameRecord({ puzzle, result: 'solved', showsTime: true });
  checkEqual(readGameRecord(JSON.parse(JSON.stringify(game))).size, 5);
  checkEqual(makeScorecard(analyse(game), game, [game]).nextStep.practice, null);
  checkEqual(findNewBests(game, []), []);
  checkEqual(findNewBests(game, [{ ...game, id: 'before', turns: 999, finishedAt: game.finishedAt - 1 }]), ['turns']);
});

test('Stars of her own levels do not open themes or badges', () => {
  const progress = new Progress();
  progress.finish('my-little-one', 3, 'normal');
  progress.finish('spark-1', 2, 'normal');
  checkEqual(countTowards({ stars: 9 }, { progress }).now, 2);
  checkEqual(countTowards({ threeStars: 9 }, { progress }).now, 0);
});

test('A cube that is not in the list any more sleeps in the save', () => {
  const big = new Puzzle(5);
  big.session = new CubeSession(5, createScramble(5));
  const save = JSON.parse(JSON.stringify(makeSave(readSave(null))));
  save.puzzles[5] = big.toSaveData();
  save.size = 5;
  const opened = readSave(upgradeSave(save));
  checkEqual(opened.size, 3);
  checkEqual([...opened.puzzles.keys()], [2, 3, 4]);
  checkEqual(JSON.stringify(makeSave(opened).puzzles[5]), JSON.stringify(save.puzzles[5]));
});
