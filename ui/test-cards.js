// The card before a timed test (the rules) and the card after it (how it went).

import { ENOUGH_RESULTS, findAverage, findLimits, findResults, isInTime } from '../challenge/limits.js';
import { isPuzzleOpen, puzzlesFor } from '../challenge/tests.js';
import { comparePressure, describePressure } from '../coach/pressure.js';
import { turnsOf } from '../coach/words.js';
import { timeToText } from '../engine/stopwatch.js';
import { placeOfLevel } from '../lessons/worlds.js';
import { openCard } from './cards.js';
import { showGuide } from './guide.js';
import { make, makeButton } from './make.js';

const find = (id) => document.getElementById(id);

/** Gives { answer: 'start', 'breath' or '', puzzle, limits }. */
export async function openRulesCard({ test, cube, progress, games, words, settings, onSound, chosen }) {
  const puzzles = puzzlesFor(test, cube);
  let puzzle = puzzles.find((each) => each === chosen && isPuzzleOpen(progress, each)) ?? puzzles.find((each) => isPuzzleOpen(progress, each));
  find('rules-title').textContent = `${test.name}, ${cube.name}`;
  find('time-sounds').checked = settings.timeSounds;
  find('time-sounds').onchange = (event) => onSound(event.target.checked);
  find('time-sounds-box').hidden = test.clock !== 'countdown';
  const draw = () => {
    find('rules-puzzles').replaceChildren(...puzzles.map((each) => {
      const button = makeButton({ text: words(each.name), onClick: () => { puzzle = each; draw(); find('rules-puzzles').children[puzzles.indexOf(each)].focus(); } });
      button.setAttribute('aria-pressed', String(each === puzzle));
      button.disabled = !isPuzzleOpen(progress, each);
      if (button.disabled) button.title = `First finish ${placeOfLevel(each.level)}`;
      return button;
    }));
    find('rules-goal').textContent = `${words(puzzle.level.goal)}.`;
    find('rules-list').replaceChildren(...describeRules({ test, puzzle, games }).map((rule) => make('li', '', rule)));
  };
  draw();
  const answer = await openCard('rules-card');
  return { answer, puzzle, limits: findLimits({ test, puzzle, games }) };
}

export function describeRules({ test, puzzle, games }) {
  const limits = findLimits({ test, puzzle, games }).map((limit) => limit && timeToText(limit));
  const { count, average } = findAverage(games, puzzle.level.id);
  const known = average === null
    ? `I know ${Math.min(count, ENOUGH_RESULTS)} of the ${ENOUGH_RESULTS} results I need. Until then I choose a time for you.`
    : `That comes from your own last games. Your average is ${timeToText(average)}.`;
  const time = {
    quiet: 'There is no limit. The clock only counts.',
    average: average === null ? `Aim for ${limits[0]}. ${known}` : `Your average is ${limits[0]}. Can you be a little faster?`,
    countdown: limits.length > 1 ? `Your times are ${limits.slice(0, -1).join(', ')} and ${limits.at(-1)}. ${known}` : `You have ${limits[0]}. ${known}`,
  }[test.clock];
  return [
    time,
    test.clock === 'quiet'
      ? 'Look first. The clock starts with your first turn.'
      : 'After 3, 2, 1 the cube appears. Look first! The clock starts with your first turn, or by itself after 15 seconds.',
    { quiet: 'You may ask for hints.', average: 'Hints rest until your average has passed.', countdown: 'Hints rest until the time is up. Then you can finish without a clock.' }[test.clock],
    'You can pause. The cube hides while the clock rests.',
  ];
}

/** Gives 'again', 'practice', 'review' or 'other'. */
export function openResultCard({ testRun, games, howFar, report, drawScore, drawNews }) {
  const { test, limits } = testRun;
  const last = testRun.games.at(-1) ?? null;
  find('result-title').textContent = titleFor(testRun, last);
  const isSolved = report?.game.result === 'solved';
  showGuide(find('result-guide'), isSolved ? 'testDone' : 'testStopped');
  find('result-numbers').textContent = limits.length === 1 && last ? numbersOf(last) : '';
  find('result-rounds').hidden = limits.length === 1;
  find('result-rounds').replaceChildren(...limits.map((limit, i) => make('li', '', make('b', '', `Puzzle ${i + 1}`), ` ${describeRound(testRun.games[i], limit)}`)));
  find('result-notes').replaceChildren(...describeNext({ testRun, games, howFar }).map((note) => make('p', '', note)));
  drawNews(find('result-news'));
  find('result-score').replaceChildren();
  if (isSolved) drawScore(find('result-score'));
  find('result-review').hidden = !report;
  find('result-calm').hidden = test.clock === 'quiet' || testRun.inTime === limits.length;
  return openCard('result-card');
}

function titleFor({ test, inTime, rounds }, last) {
  if (rounds > 1) return `${inTime} of ${rounds} in time`;
  if (last?.result !== 'solved') return 'A good try!';
  if (test.clock === 'quiet') return 'Nicely warmed up!';
  if (!isInTime(last)) return 'You finished it!';
  return test.clock === 'average' ? 'Faster than your goal!' : 'In time!';
}

function numbersOf({ milliseconds, turns, test: { limit } }) {
  return `${timeToText(milliseconds)}${limit === null ? '' : `, goal ${timeToText(limit)}`}, ${turnsOf(turns)}`;
}

function describeRound(game, limit) {
  if (!game) return 'not started';
  const time = `${timeToText(game.milliseconds)} of ${timeToText(limit)}`;
  if (game.result !== 'solved') return `stopped after ${timeToText(game.milliseconds)}`;
  return isInTime(game) ? `✓ ${time}, in time` : `${time}, finished after the time`;
}

/** What this test changes, in plain numbers. */
function describeNext({ testRun: { test, puzzle, limits, isOver }, games, howFar }) {
  const { count, average } = findAverage(games, puzzle.level.id);
  const next = findLimits({ test, puzzle, games })[0];
  const compared = comparePressure(findResults(games, puzzle.level.id));
  return [
    howFar && test.clock === 'countdown' && `${isOver ? 'When the time was up' : 'When you stopped'}: ${howFar}`,
    average === null
      ? `I know ${count} of the ${ENOUGH_RESULTS} results I need. After that, every goal comes from your own times.`
      : `Your average for this puzzle is now ${timeToText(average)}.`,
    test.clock === 'countdown' && (next === limits[0]
      ? `Next time you get ${timeToText(next)} again.`
      : `Next time you get ${timeToText(next)}. This time it was ${timeToText(limits[0])}.`),
    compared.change !== null && `Without a clock you use ${turnsOf(Math.round(compared.calm.turns))} on average, and with a clock ${Math.round(compared.timed.turns)}.`,
    test.clock !== 'quiet' && describePressure(compared),
  ].filter(Boolean);
}
