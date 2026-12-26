import { test, check, checkEqual } from '../mini-test.js';
import { findAverage, findLimits, findOutcomes, findRoom } from '../../challenge/limits.js';
import { CHALLENGE_CUBES, TESTS, findTest, isChallengeOpen, isPuzzleOpen, puzzlesFor } from '../../challenge/tests.js';
import { Progress } from '../../lessons/progress.js';

const PUZZLE = CHALLENGE_CUBES[0].puzzles.find(({ level }) => level.id === 'spark-7'); // First limit: 3 minutes.
const SHORT = CHALLENGE_CUBES[0].puzzles[0]; // First limit: 45 seconds.
const SECOND = 1000;

/** A finished game with only the parts that the limits look at. */
const game = (seconds, more = {}) => ({
  level: 'spark-7', difficulty: 'normal', result: 'solved', hasTimes: true, milliseconds: seconds * SECOND, help: { move: 0, watch: 0 }, words: null, test: null, ...more,
});
let sets = 0;
const timed = (seconds, limit, more = {}) => {
  sets += 1;
  return game(seconds, { test: { kind: 'beatClock', limit: limit * SECOND, set: `set${sets}`, round: 0, rounds: 1 }, ...more });
};
const limitAfter = (games, id = 'beatClock') => findLimits({ test: findTest(id), puzzle: PUZZLE, games }).map((limit) => limit / SECOND);

test('Without three results she gets the first limit of the puzzle', () => {
  checkEqual(limitAfter([]), [180]);
  checkEqual(limitAfter([game(20), game(20)]), [180]);
  checkEqual(findAverage([game(20), game(20)], 'spark-7'), { count: 2, average: null });
});

test('With three results the limit is her own average and half as much again', () => {
  checkEqual(limitAfter([game(60), game(80), game(100)]), [120]); // The average is 80.
  checkEqual(limitAfter([game(900), game(60), game(80), game(100), game(80), game(80)]), [120]); // Only the last five.
  checkEqual(limitAfter([game(60), game(62), game(64)]), [95]); // 93 becomes a whole step of five.
});

test('Games that say nothing about her time are left out', () => {
  const others = [
    game(5, { level: 'spark-8' }), game(5, { difficulty: 'easy' }), game(5, { result: 'stopped' }), game(5, { hasTimes: false }),
    game(5, { help: { move: 1, watch: 0 } }), game(5, { help: { move: 0, watch: 1 } }), game(5, { words: { isReal: true } }),
  ];
  checkEqual(findAverage([game(60), ...others, game(80), game(100)], 'spark-7'), { count: 3, average: 80000 });
});

test('After a success the limit is a little tighter, and never tighter than 1.1 times her average', () => {
  // The average is 80. The room goes from 1.5 to 1.395, and 111.6 becomes 115.
  checkEqual(limitAfter([game(80), game(80), timed(80, 120)]), [115]);
  const games = [game(80), game(80), game(80)];
  let limit = limitAfter(games)[0];
  for (let i = 0; i < 20; i += 1) {
    games.push(timed(80, limit));
    const [next] = limitAfter(games);
    check(next <= limit, `After a success the limit went from ${limit} to ${next}`);
    limit = next;
  }
  checkEqual(limit, 90); // 1.1 times 80 is 88.
});

test('One miss changes nothing, and two misses in a row make it easier', () => {
  const calm = [game(80), game(80), game(80)];
  const miss = () => timed(120, 120, { result: 'stopped' });
  checkEqual(limitAfter(calm), [120]);
  checkEqual(limitAfter([...calm, miss()]), [120]);
  checkEqual(limitAfter([...calm, miss(), miss()]), [150]); // The room is 1.875.
  checkEqual(limitAfter([...calm, miss(), timed(80, 120), miss()]), [115]); // Not in a row.
  // Even if her average went down in between, two misses never make it harder.
  const [next] = limitAfter([...calm, ...Array.from({ length: 5 }, () => game(20)), miss(), miss()]);
  check(next > 120, `It became ${next}`);
});

test('Finishing after the time is a miss, but still a result', () => {
  const late = timed(150, 120);
  checkEqual(findOutcomes([late], 'beatClock', 'spark-7'), [{ outcome: 'missed', limit: 120000 }]);
  checkEqual(findAverage([game(60), game(60), late], 'spark-7').average, 90000);
});

test('A Pressure Test has four puzzles with less and less time, and counts as one test', () => {
  const pressure = findTest('pressure');
  checkEqual(findLimits({ test: pressure, puzzle: SHORT, games: [] }), [45000, 45000, 40000, 35000]); // 45, 40.5, 36 and 31.5 in steps of five.
  const round = (i, result) => ({ ...game(10, { level: 'spark-4', result }), test: { kind: 'pressure', limit: 45000, set: 'one', round: i, rounds: 4 } });
  const outcome = (...results) => findOutcomes(results.map((result, i) => round(i, result)), 'pressure', 'spark-4').map((each) => each.outcome);
  checkEqual(outcome('solved', 'solved', 'solved', 'solved'), ['inTime']);
  checkEqual(outcome('solved', 'solved', 'solved', 'stopped'), ['between']);
  checkEqual(outcome('solved', 'stopped'), ['missed']);
});

test('Room never grows past 2.5, and other tests do not count', () => {
  checkEqual(findRoom(Array.from({ length: 40 }, () => ({ outcome: 'missed' }))).room, 2.5);
  checkEqual(limitAfter([game(80), game(80), timed(80, 120)], 'warmUp'), [0]); // No limit at all.
  checkEqual(findLimits({ test: findTest('warmUp'), puzzle: PUZZLE, games: [] }), [null]);
  checkEqual(limitAfter([game(80), game(80), game(83)], 'beatYourself'), [81]); // Exactly her average.
});

test('Every cube has every test, with real levels and shorter ones for the Pressure Test', () => {
  checkEqual(TESTS.length, 5);
  for (const cube of CHALLENGE_CUBES) {
    for (const each of TESTS) {
      const puzzles = puzzlesFor(each, cube);
      check(puzzles.length > 0, `${cube.name} has nothing for ${each.name}`);
      check(puzzles.every(({ level }) => level?.makePuzzle), `${cube.name} has a puzzle without a level`);
    }
  }
});

test('The Time Challenge opens after the first boss, and each puzzle after its own level', () => {
  const progress = new Progress();
  check(!isChallengeOpen(progress), 'It was open at the start');
  progress.finish('spark-10', 1, 'normal');
  check(isChallengeOpen(progress), 'The boss did not open it');
  check(!isPuzzleOpen(progress, PUZZLE), 'A puzzle she never met was open');
  progress.finish('spark-7', 1, 'normal');
  check(isPuzzleOpen(progress, PUZZLE), 'Her own puzzle was closed');
  const free = new Progress();
  free.playAnything = true;
  check(isChallengeOpen(free) && isPuzzleOpen(free, PUZZLE), 'Play anything did not open it');
});
