import { test, check, checkEqual } from '../mini-test.js';
import { describeHowFar } from '../../challenge/how-far.js';
import { CHALLENGE_CUBES, findTest, puzzlesFor } from '../../challenge/tests.js';
import { TestRun } from '../../challenge/test-run.js';
import { analyse } from '../../coach/analyse.js';
import { kindOf } from '../../coach/compare.js';
import { makeGameRecord, readGameRecord } from '../../coach/game-record.js';
import { comparePressure, describePressure } from '../../coach/pressure.js';
import { makeReport } from '../../coach/report.js';
import { makeScorecard } from '../../coach/scorecard.js';
import { namesFrom } from '../../controls/view-names.js';
import { createRandom } from '../../engine/random.js';
import { Stopwatch } from '../../engine/stopwatch.js';

const FRONT = namesFrom('U', 'F');
const [TWO, WORDS] = ['2', 'words'].map((id) => CHALLENGE_CUBES.find((cube) => cube.id === id));

/** A test with a clock that only moves when we say so. */
function startTest({ kind = 'beatClock', cube = TWO, number = 0, limits = [60000], seed = 1 } = {}) {
  const wall = { time: 1000 };
  const testRun = new TestRun({ test: findTest(kind), puzzle: puzzlesFor(findTest(kind), cube)[number], limits, random: createRandom(seed) });
  const useWall = () => { testRun.run.puzzle.clock = new Stopwatch(0, () => wall.time); };
  useWall();
  return { testRun, wall, useWall };
}

/** Solve it by Zib's way, with the same time for each turn. */
function solve(run, wall, pause, most = Infinity) {
  const { puzzle, level, words } = run;
  const moves = words
    ? words.goal.plan(puzzle.session.cube, FRONT).flatMap((step) => step.moves)
    : level.hints === 'shortest'
      ? puzzle.session.scramble.toReversed().map((move) => ({ ...move, direction: -move.direction }))
      : level.steps(puzzle.session.cube).flatMap((step) => step.moves);
  for (const move of moves.slice(0, most)) {
    if (puzzle.isSolved) return;
    puzzle.clock.start();
    wall.time += pause;
    puzzle.session.turn(move);
    puzzle.record({ kind: 'turn', move, by: 'her', names: FRONT });
    words?.look(puzzle.session.cube, FRONT);
    puzzle.checkSolved(FRONT);
  }
}

const record = (run, more) => makeGameRecord({ puzzle: run.puzzle, run, result: run.puzzle.isSolved ? 'solved' : 'stopped', showsTime: true, ...more });

test('The countdown is right even when frames drop', () => {
  for (const frames of [[16, 16, 16, 9952], [10000], [3000, 1, 6999]]) {
    const { testRun, wall } = startTest();
    testRun.run.puzzle.clock.start();
    for (const passed of frames) { wall.time += passed; testRun.checkTime(); }
    checkEqual([testRun.used, testRun.left, testRun.isOver], [10000, 50000, false]);
  }
});

test('The countdown rests while the clock is paused, and the time is up only once', () => {
  const { testRun, wall } = startTest();
  const { clock } = testRun.run.puzzle;
  clock.start();
  wall.time += 20000;
  clock.pause(); // The tab is hidden, for an hour.
  wall.time += 3600000;
  checkEqual([testRun.left, testRun.checkTime()], [40000, false]);
  clock.start();
  wall.time += 39999;
  checkEqual([testRun.left, testRun.checkTime()], [1, false]);
  wall.time += 5000; // One very late frame.
  checkEqual([testRun.left, testRun.checkTime(), testRun.checkTime()], [0, true, false]);
});

test('The clock turns amber near the end, and never in a warm-up', () => {
  const { testRun, wall } = startTest();
  testRun.run.puzzle.clock.start();
  wall.time += 47999;
  check(!testRun.isNearly, 'It was amber too early');
  wall.time += 1; // The last fifth: 12 of 60 seconds.
  check(testRun.isNearly, 'It was not amber');
  const quiet = startTest({ kind: 'warmUp', limits: [null] });
  quiet.testRun.run.puzzle.clock.start();
  quiet.wall.time += 1e7;
  checkEqual([quiet.testRun.isNearly, quiet.testRun.checkTime(), quiet.testRun.left], [false, false, null]);
});

test('Every test of every cube can be played, and its record can be read again', () => {
  for (const cube of CHALLENGE_CUBES) {
    for (const kind of ['warmUp', 'beatYourself', 'beatClock', 'pressure', 'champion']) {
      puzzlesFor(findTest(kind), cube).forEach((_, number) => {
        const { testRun, wall } = startTest({ kind, cube, number, limits: [kind === 'warmUp' ? null : 900000] });
        solve(testRun.run, wall, 1000);
        const name = `${cube.name} ${kind} ${testRun.puzzle.name}`;
        check(testRun.run.puzzle.isSolved, `${name} was not solved`);
        const game = record(testRun.run);
        testRun.finishRound(game);
        checkEqual([game.isTimed, game.stars, testRun.inTime], [kind !== 'warmUp', null, kind === 'warmUp' ? 0 : 1]);
        checkEqual(game.skills.underTime !== undefined, kind !== 'warmUp');
        checkEqual(readGameRecord(JSON.parse(JSON.stringify(game))), JSON.parse(JSON.stringify(game)));
        const card = makeScorecard(analyse(game), game, [game]);
        check(card.canDo.length + card.improve.length > 0, `${name} has an empty scorecard`);
      });
    }
  }
});

test('All puzzles of one Pressure Test belong together, each with its own limit', () => {
  const { testRun, wall, useWall } = startTest({ kind: 'pressure', limits: [40000, 35000, 3000, 25000] });
  while (true) {
    solve(testRun.run, wall, 2000); // Three turns take six seconds.
    testRun.finishRound(record(testRun.run));
    if (!testRun.hasNextRound) break;
    testRun.nextRound();
    useWall();
  }
  checkEqual(testRun.games.map((game) => [game.test.round, game.test.limit]), [[0, 40000], [1, 35000], [2, 3000], [3, 25000]]);
  checkEqual([new Set(testRun.games.map((game) => game.test.set)).size, testRun.inTime], [1, 3]);
});

test('Working under time gives more points for time that is left', () => {
  const points = (pause, limit) => {
    const { testRun, wall } = startTest({ limits: [limit] });
    solve(testRun.run, wall, pause);
    return record(testRun.run).skills.underTime.points;
  };
  // Three turns of two seconds are six seconds.
  checkEqual(points(2000, 6000), 70); // Just in time.
  checkEqual(points(2000, 12000), 100); // Half of it left.
  checkEqual(points(2000, 3000), 25); // Twice the time.
});

test('When the time is up she hears a true sentence about how far she got', () => {
  const start = startTest({ kind: 'champion' }).testRun.run;
  check(describeHowFar(start).includes('looking around'), describeHowFar(start));
  for (const cube of CHALLENGE_CUBES) {
    for (const kind of ['beatClock', 'champion']) {
      puzzlesFor(findTest(kind), cube).forEach((_, number) => {
        for (const seed of [1, 2, 3]) {
          const { testRun, wall } = startTest({ kind, cube, number, seed });
          solve(testRun.run, wall, 1000, 2);
          if (testRun.run.puzzle.isSolved || testRun.run.puzzle.turns === 0) continue; // Some plans begin by turning the whole cube.
          const text = describeHowFar(testRun.run);
          check(/\d/.test(text) && !/undefined|NaN|null/.test(text), text);
        }
      });
    }
  }
  const story = startTest({ kind: 'champion', cube: WORDS }).testRun.run;
  solve(story, { time: 0 }, 1000, 1);
  check(/^You had \d of \d sentences in place/.test(describeHowFar(story)), describeHowFar(story));
});

test('Timed and calm games are kept apart, and the report compares them', () => {
  const games = [];
  const play = (kind, limit, pause, i) => {
    const { testRun, wall } = startTest({ kind, limits: [limit], seed: i + 1 });
    solve(testRun.run, wall, pause);
    games.push(record(testRun.run, { finishedAt: 1000000 + games.length }));
  };
  for (let i = 0; i < 3; i += 1) play('warmUp', null, 2000, i);
  const early = makeReport({ games, days: {}, period: null, kind: kindOf(games[0]), family: 2, kindName: 'it' });
  checkEqual(early.pressure, null);
  for (let i = 0; i < 2; i += 1) play('beatClock', 60000, 1000, i);
  check(describePressure(comparePressure(games)).includes('1 more with a clock'), describePressure(comparePressure(games)));
  play('beatClock', 60000, 1000, 2);
  check(kindOf(games[0]) !== kindOf(games[5]), 'Timed and calm games are the same kind');
  const { pressure, points } = makeReport({ games, days: {}, period: null, kind: kindOf(games[0]), family: 2, kindName: 'it' });
  checkEqual([points.length, pressure.calm.games, pressure.timed.games], [3, 3, 3]);
  checkEqual([pressure.calm.milliseconds, pressure.timed.milliseconds, pressure.change], [6000, 3000, 'same']);
});

test('The comparison says honestly when a clock changes her turns', () => {
  const game = (turns, isTimed, undos = 0) => ({ turns, isTimed, milliseconds: 1000, events: Array.from({ length: undos }, () => [0, 'undo']) });
  const compare = (calm, timed) => comparePressure([...calm.map((turns) => game(turns, false)), ...timed.map((turns) => game(turns, true, 2))]);
  checkEqual(compare([10, 10, 10], [15, 15, 15]).change, 'more');
  checkEqual(compare([10, 10, 10], [7, 7, 7]).change, 'fewer');
  checkEqual(compare([10, 10, 10], [11, 11, 11]).change, 'same');
  checkEqual(compare([10, 10, 10], [11, 11, 11]).timed.takenBack, 2);
  checkEqual(compare([10, 10], [11, 11, 11]).change, null);
});

test('A game from Stage 7 still opens, and a damaged test is noticed', () => {
  const { testRun, wall } = startTest();
  solve(testRun.run, wall, 1000);
  const now = JSON.parse(JSON.stringify(record(testRun.run)));
  const { test: _, ...old } = { ...now, version: 2, isTimed: false };
  checkEqual(readGameRecord(old), { ...old, version: 3, test: null });
  for (const damage of ['soon', { kind: 'beatClock' }, { ...now.test, limit: -5 }, undefined]) checkEqual(readGameRecord({ ...now, test: damage }), null);
});
