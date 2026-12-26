// The progress report: a sentence, a few numbers, charts, a skill map, and all
// her games. The numbers come from coach/report.js.

import { familyOf } from '../coach/compare.js';
import { findTest } from '../challenge/tests.js';
import { describePressure } from '../coach/pressure.js';
import { findBests } from '../coach/bests.js';
import { PERIODS, countHints, findKinds, makeReport } from '../coach/report.js';
import { LEVELS } from '../coach/skill-rules.js';
import { countOf, turnsOf } from '../coach/words.js';
import { timeToText } from '../engine/stopwatch.js';
import { WORLDS, findLevel } from '../lessons/worlds.js';
import { methodFor } from '../solver/methods.js';
import { fillButton } from './icons.js';
import { createLineChart } from './line-chart.js';
import { make, makeButton } from './make.js';
import { nameOfLevel } from './scorecard-view.js';
import { createStars } from './stars.js';

const GAMES_AT_ONCE = 15;
const find = (id) => document.getElementById(id);
const dayName = (time) => new Date(time).toLocaleDateString('en', { day: 'numeric', month: 'short' });

export class ReportScreen {
  constructor({ words, onBack, onOpen, onPlay, onParent }) {
    Object.assign(this, { words, onOpen, onPlay });
    this.period = 30;
    this.kind = null;
    fillButton(find('report-back'), 'home', 'Home');
    find('report-back').addEventListener('click', onBack);
    fillButton(find('report-parent'), 'print', 'One page for a parent');
    find('report-parent').addEventListener('click', onParent);
    find('report-periods').append(...PERIODS.map(({ days, name }) => {
      const button = makeButton({ text: name, onClick: () => { this.period = days; this.draw(); } });
      button.dataset.days = days ?? 'all';
      return button;
    }));
    find('report-kind').addEventListener('change', (event) => { this.kind = event.target.value; this.draw(); });
  }

  /** `history` is the HistoryStore, `days` her play time and `progress` her stars. */
  show({ history, playTime, progress, notebook, playerName, settings }) {
    Object.assign(this, { history, playTime, progress, notebook, settings });
    this.shown = GAMES_AT_ONCE;
    find('report-title').textContent = `Progress: ${playerName}`;
    find('report-panel').scrollTop = 0;
    this.draw();
  }

  draw() {
    const { games } = this.history;
    const kinds = findKinds(games);
    if (!kinds.some(({ kind }) => kind === this.kind)) this.kind = (kinds.find(({ example }) => !findLevel(example.level)?.isDaily) ?? kinds[0])?.kind ?? null;
    for (const button of find('report-periods').children) {
      button.setAttribute('aria-pressed', String(button.dataset.days === String(this.period ?? 'all')));
    }
    find('report-kind').replaceChildren(...kinds.map(({ kind, example }) => new Option(this.nameOf(example), kind, false, kind === this.kind)));
    find('report-filters').hidden = games.length === 0;
    const { isKept, damaged } = this.history;
    find('report-kept').hidden = isKept && damaged === 0;
    find('report-kept').textContent = isKept
      ? `${countOf(damaged, 'saved game')} could not be read, so this report leaves them out.`
      : 'This browser does not keep games, so this report starts again when the page closes.';
    if (games.length === 0) this.drawEmpty();
    else this.drawReport(kinds);
  }

  drawEmpty() {
    find('report-content').replaceChildren(
      make('p', 'summary', 'Your first finished puzzle will appear here.'),
      makeButton({ icon: 'play', text: 'Play', isMain: true, onClick: this.onPlay }),
    );
  }

  drawReport(kinds) {
    const example = kinds.find(({ kind }) => kind === this.kind)?.example;
    const report = makeReport({
      games: this.history.games,
      days: this.playTime.days,
      period: this.period,
      kind: this.kind,
      family: example ? familyOf(example) : 2,
      written: this.notebook.sentences,
      kindName: example ? this.nameOf(example) : 'puzzles',
    });
    const levelTiles = WORLDS.map(({ label, levels }) => (
      tile(`${label} levels`, `${levels.filter(({ id }) => this.progress.isDone(id)).length} of ${levels.length}`)));
    find('report-content').replaceChildren(
      make('p', 'summary', report.summary),
      make('div', 'tiles',
        tile('Play time', timeInWords(report.playTime)),
        tile('Puzzles finished', report.solved),
        tile('Sentences made', report.sentences),
        ...levelTiles),
      ...this.drawBests(),
      ...this.drawCharts(report),
      ...(report.pressure ? [this.drawPressure(report.pressure)] : []),
      ...(report.skills.length > 0 ? [this.drawSkills(report.skills, familyOf(example))] : []),
      this.drawGames(report.games),
    );
  }

  /** Her own best games, for each cube she has solved from a whole mix. */
  drawBests() {
    const bests = Object.entries(findBests(this.history.games)).filter(([, { hints }]) => hints);
    if (bests.length === 0) return [];
    const kinds = [['milliseconds', 'Time', timeToText], ['turns', 'Turns', String], ['hints', 'Fewest hints', String]]
      .filter(([kind]) => kind !== 'milliseconds' || this.settings.showTimer);
    const cell = (best, say) => (best ? make('td', '', make('b', '', say(best.value)), ` ${dayName(best.finishedAt)}`) : make('td', '', '–'));
    return [make('section', '', make('h3', '', 'Your bests'),
      make('table', 'pressure bests',
        make('tr', '', make('td'), ...kinds.map(([, name]) => make('th', '', name))),
        ...bests.map(([size, best]) => make('tr', '', make('th', '', `${size}×${size}`), ...kinds.map(([kind, , say]) => cell(best[kind], say))))),
      make('p', 'quiet', 'From whole mixed cubes: free play and the boss levels. Time and turns count when you made every turn yourself.'))];
  }

  drawCharts({ points, rests }) {
    if (points.length === 0) return [];
    const chart = (title, key, format, isTime) => createLineChart({
      title, rests, format, isTime, points: points.map((point) => ({ value: point[key], when: dayName(point.finishedAt) })),
    });
    const whole = (value) => String(Math.round(value));
    return [make('section', '', make('h3', '', 'Game by game'),
      make('div', 'charts',
        ...(points.some(({ milliseconds }) => milliseconds !== null) ? [chart('Time', 'milliseconds', timeToText, true)] : []),
        chart('Turns', 'turns', whole),
        chart('Hints', 'hints', whole)),
      rests.length > 0 ? make('p', 'quiet', 'A gap in a line is a rest of three days or more.') : null)];
  }

  /** Does a clock change how she plays? Two columns, next to each other. */
  drawPressure(pressure) {
    const { calm, timed } = pressure;
    const row = (name, say) => make('tr', '', make('th', '', name), ...[calm, timed].map((side) => make('td', '', side.games === 0 ? '–' : say(side))));
    return make('section', '', make('h3', '', 'With a clock and without'),
      make('table', 'pressure',
        make('tr', '', make('td'), make('th', '', 'No clock'), make('th', '', 'With a clock')),
        row('Games', ({ games }) => String(games)),
        row('Turns', ({ turns }) => String(Math.round(turns))),
        row('Turns taken back', ({ takenBack }) => String(Math.round(takenBack * 10) / 10)),
        row('Time', ({ milliseconds }) => timeToText(milliseconds))),
      make('p', '', describePressure(pressure)),
      make('p', 'quiet', 'These are averages of your last five finished games of this puzzle, each way.'));
  }

  drawSkills(skills, family) {
    const rows = skills.map(({ name, then, now }) => {
      const track = make('span', 'track', ...LEVELS.map((_, i) => (
        make('i', [i === then && 'then', i === now && 'now'].filter(Boolean).join(' ')))));
      track.setAttribute('aria-hidden', 'true');
      const words = then === now ? LEVELS[now] : `${LEVELS[then]}, now ${LEVELS[now]}`;
      return make('li', '', make('span', 'skill', name), track, make('span', 'level-words', words));
    });
    return make('section', '', make('h3', '', `Skill map for the ${family === 'words' ? 'Word Cube' : `${family}×${family}`}`),
      make('p', 'legend', make('i', 'then'), 'Then ', make('i', 'now'), 'Now'),
      make('ul', 'skill-map', ...rows),
      make('p', 'quiet', `Steps from left to right: ${LEVELS.join(', ')}. A step takes three games in a row.`));
  }

  drawGames(games) {
    const latest = [...games].reverse();
    const section = make('section', '', make('h3', '', 'All your games'));
    if (latest.length === 0) section.append(make('p', '', 'No games in this time.'));
    section.append(make('ul', 'game-list', ...latest.slice(0, this.shown).map((game) => this.drawGame(game))));
    if (latest.length > this.shown) {
      section.append(makeButton({ icon: 'down', text: 'Show more', onClick: () => { this.shown += GAMES_AT_ONCE; this.draw(); } }));
    }
    return section;
  }

  drawGame(game) {
    const hints = countHints(game.help);
    const facts = [
      dayName(game.finishedAt), game.test && findTest(game.test.kind)?.name, turnsOf(game.turns), game.showsTime && timeToText(game.milliseconds),
      methodFor(game.size) && (hints === 0 ? 'no hints' : countOf(hints, 'hint')), game.result === 'stopped' && 'stopped on the way',
    ].filter(Boolean).join(', ');
    const button = makeButton({ icon: 'watch', text: 'Look back', onClick: () => this.onOpen(game) });
    return make('li', '', make('span', 'words', make('b', '', this.nameOf(game)), make('span', '', facts)),
      game.stars ? createStars(game.stars) : null, button);
  }

  /** A short name for a game: "2×2" or "World 1, level 8: Sunny side up, challenge". */
  nameOf(game) {
    return nameOfGame(game, this.words);
  }
}

export function nameOfGame({ type, level: id, size, difficulty, isTimed, words: task }, words) {
  if (type === 'free') return `${size}×${size}`;
  const level = findLevel(id);
  const extra = { easy: ', practice', challenge: ', challenge' }[difficulty] ?? '';
  const real = task?.isReal ? ', real stickers' : '';
  return level ? `${nameOfLevel(level, words)}${extra}${real}${isTimed ? ', timed' : ''}` : `${size}×${size} level`;
}

function tile(name, value) {
  return make('div', 'tile', make('b', '', String(value)), make('span', '', name));
}

export function timeInWords(milliseconds) {
  if (milliseconds > 0 && milliseconds < 60000) return 'under 1 min';
  const minutes = Math.floor(milliseconds / 60000);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}
