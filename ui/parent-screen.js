// The one-page report for a parent, on a white sheet that can be printed or
// saved as a PDF. The facts come from coach/parent-report.js.

import { SKILL_MEANS, makeParentReport } from '../coach/parent-report.js';
import { PERIODS } from '../coach/report.js';
import { LEVELS } from '../coach/skill-rules.js';
import { countOf } from '../coach/words.js';
import { fillButton } from './icons.js';
import { make, makeButton } from './make.js';
import { nameOfGame, timeInWords } from './report-screen.js';
import { nameOfLevel } from './scorecard-view.js';

const find = (id) => document.getElementById(id);
const dayName = (time) => new Date(time).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' });
const lowerFirst = (text) => text[0].toLowerCase() + text.slice(1);

export class ParentScreen {
  constructor({ words, onBack }) {
    this.words = words;
    this.period = 30;
    fillButton(find('parent-back'), 'back', 'Back');
    find('parent-back').addEventListener('click', onBack);
    fillButton(find('parent-print'), 'print', 'Print or save as PDF');
    find('parent-print').addEventListener('click', () => window.print());
    // Inside another web page, browsers block printing.
    const canPrint = window.self === window.top;
    find('parent-print').hidden = !canPrint;
    find('parent-note').hidden = canPrint;
    find('parent-periods').append(...PERIODS.map(({ days, name }) => {
      const button = makeButton({ text: name, onClick: () => { this.period = days; this.draw(); } });
      button.dataset.days = days ?? 'all';
      return button;
    }));
  }

  show({ history, playTime, progress, playerName }) {
    Object.assign(this, { history, playTime, progress, playerName });
    find('parent-panel').scrollTop = 0;
    this.draw();
  }

  draw() {
    for (const button of find('parent-periods').children) {
      button.setAttribute('aria-pressed', String(button.dataset.days === String(this.period ?? 'all')));
    }
    const report = makeParentReport({ games: this.history.games, days: this.playTime.days, progress: this.progress, period: this.period });
    find('parent-sheet').replaceChildren(
      make('h3', 'sheet-title', `Progress report: ${this.playerName}`),
      make('p', 'sheet-dates', `Twistonaut, ${dayName(report.from)} to ${dayName(report.to)}`),
      drawFacts(report.facts),
      section('Strengths', drawStrengths(report.strengths)),
      section('Areas to improve', this.drawImprove(report.improve, report.facts.solved)),
      section('Level of change', ...this.drawChange(report)),
      section('Suggested practice', this.drawPractice(report)),
      make('p', 'sheet-note', `Skill levels go from ${LEVELS.map(lowerFirst).join(', ').replace(/, (\w+)$/, ' to $1')}. A step takes three games in a row, so one lucky or tired game changes nothing. Everything here is counted from saved games by fixed rules, and only compared with earlier games by the same player.`),
    );
  }

  drawImprove(improve, solved) {
    if (solved === 0) return make('p', '', 'There are no finished puzzles in this time, so there is nothing to compare yet.');
    if (improve.length === 0) return make('p', '', 'Nothing stands out. Harder puzzles and new levels are a good next step.');
    return list(improve.map(({ name, cube, level, means }) => [make('b', '', `${name}, ${cube}: ${level}.`), ` This is ${means}.`]));
  }

  drawChange({ changes, wentUp, wentDown, numbers }) {
    const parts = [];
    if (changes.length === 0) parts.push(make('p', '', 'No skill has moved to another level in this time.'));
    else {
      parts.push(make('p', '', `${[wentUp > 0 && `${countOf(wentUp, 'skill')} went up`, wentDown > 0 && `${countOf(wentDown, 'skill')} took a step back`].filter(Boolean).join(', and ')}.${wentUp + wentDown > changes.length ? ' The biggest changes:' : ''}`));
      parts.push(list(changes.map(({ name, cube, level, levelThen }) => [make('b', '', `${name}, ${cube}:`), ` ${lowerFirst(levelThen)} → ${lowerFirst(level)}`])));
    }
    for (const { example, count, turns, time } of numbers) {
      const what = [`${turns[0]} → ${turns[1]} turns`, time && `${time[0]} → ${time[1]}`].filter(Boolean).join(', ');
      parts.push(make('p', '', make('b', '', `${nameOfGame(example, this.words)}: `), `${what}. (Average of the first three and the last three of ${count} games.)`));
    }
    return parts;
  }

  drawPractice({ improve, nextLevel }) {
    const lines = improve.filter(({ practice }) => practice)
      .map(({ practice, name, cube }) => [make('b', '', nameOfLevel(practice, this.words)), `, for ${lowerFirst(name)} on the ${cube}`]);
    // Two skills can lead to the same level. Once is enough.
    const once = lines.filter(([level], i) => lines.findIndex(([other]) => other.textContent === level.textContent) === i);
    if (nextLevel) once.push([make('b', '', nameOfLevel(nextLevel, this.words)), ', the next new level on the map']);
    once.push(['Short and calm is enough: about ten minutes, on the days that suit you.']);
    return list(once);
  }
}

function drawFacts({ days, playTime, solved, withoutHints, levels, allLevels }) {
  const fact = (value, name) => make('div', '', make('b', '', String(value)), make('span', '', name));
  return make('div', 'sheet-facts',
    fact(days, days === 1 ? 'day with play' : 'days with play'),
    fact(timeInWords(playTime), 'play time'),
    fact(solved, solved === 1 ? 'puzzle finished' : 'puzzles finished'),
    fact(withoutHints, 'of them without hints'),
    fact(`${levels} of ${allLevels}`, 'levels done so far'));
}

function drawStrengths(strengths) {
  if (strengths.length === 0) return make('p', '', 'Still too early to say. A skill shows up here when it reaches "confident", which takes a few games.');
  return list(strengths.map(({ name, cube, level, skill }) => [make('b', '', `${name}, ${cube}: ${level}.`), ` This is ${SKILL_MEANS[skill]}.`]));
}

const section = (title, ...parts) => make('section', '', make('h4', '', title), ...parts);
const list = (lines) => make('ul', '', ...lines.map((parts) => make('li', '', ...parts)));
