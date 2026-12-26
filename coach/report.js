// Works out her progress report from the saved games. Everything here is a
// number from a real game. Days without play stay empty.

import { timeToText } from '../engine/stopwatch.js';
import { countSentences } from '../words/count-sentences.js';
import { findResults } from '../challenge/limits.js';
import { familyOf, kindOf } from './compare.js';
import { LEVELS, SKILLS, SKILLS_IN_SENTENCES, findLevels } from './skill-rules.js';
import { comparePressure } from './pressure.js';
import { turnsOf } from './words.js';

const DAY = 24 * 60 * 60 * 1000;
const ENOUGH = 3; // Games needed before we speak of a change.
const REST_DAYS = 3; // From this many days without a game, the chart shows a gap.

export const PERIODS = [
  { days: 7, name: '7 days' }, { days: 30, name: '30 days' }, { days: 90, name: '3 months' }, { days: null, name: 'All time' },
];

/** The day as text, such as "2026-03-09", in her own time zone. */
export function dayOf(time) {
  const date = new Date(time);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
}

/** How many midnights lie between two moments. */
export function daysBetween(from, to) {
  const midnight = (time) => { const date = new Date(time); return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()); };
  return Math.round((midnight(to) - midnight(from)) / DAY);
}

/** The kinds of puzzle she has finished, the one she played last first. */
export function findKinds(games) {
  const kinds = new Map();
  for (const game of [...games].reverse()) {
    if (game.result !== 'solved') continue;
    const kind = kindOf(game);
    if (!kinds.has(kind)) kinds.set(kind, { kind, example: game, count: 0 });
    kinds.get(kind).count += 1;
  }
  return [...kinds.values()];
}

/**
 * `games` are all her games, oldest first. `days` holds her play time for each
 * day: { '2026-03-09': milliseconds }. `family` is whose skills to show: see
 * compare.js. `written` are the sentences in her notebook.
 */
export function makeReport({ games, days, period, kind, family, kindName, written = [], now = Date.now() }) {
  const isInside = (time) => period === null || daysBetween(time, now) < period;
  const inside = games.filter(({ finishedAt }) => isInside(finishedAt));
  const solved = inside.filter(({ result }) => result === 'solved');
  const chosen = solved.filter((game) => kindOf(game) === kind);
  const firstDay = period === null ? '' : dayOf(now - (period - 1) * DAY);
  return {
    games: inside,
    solved: solved.length,
    playTime: Object.entries(days).filter(([day]) => day >= firstDay).reduce((sum, [, time]) => sum + time, 0),
    sentences: solved.reduce((sum, { words }) => sum + countSentences(words), 0) + written.filter(({ madeAt }) => isInside(madeAt)).length,
    points: findPoints(chosen),
    rests: findRests(chosen),
    pressure: findPressure(inside, chosen[0]),
    skills: compareSkills({ games, inside, family }),
    summary: summarise({ chosen, period, kindName, levels: findLevels(games.filter((game) => familyOf(game) === family)) }),
  };
}

/** The same puzzle with a clock and without one, or null if she has not tried it with a clock. */
function findPressure(games, example) {
  const results = example?.level ? findResults(games, example.level) : [];
  return results.some(({ isTimed }) => isTimed) ? comparePressure(results) : null;
}

/** One point on the charts for each game. Time is null when she hides the timer. */
function findPoints(games) {
  return games.map(({ id, finishedAt, turns, milliseconds, showsTime, help }) => ({
    id, finishedAt, turns, milliseconds: showsTime ? milliseconds : null, hints: countHints(help),
  }));
}

export function countHints({ question, piece, arrow, move }) {
  return question + piece + arrow + move;
}

/** Places in the list with days of rest before them: { before, days }. */
function findRests(games) {
  return games.flatMap(({ finishedAt }, i) => {
    const days = i === 0 ? 0 : daysBetween(games[i - 1].finishedAt, finishedAt) - 1;
    return days >= REST_DAYS ? [{ before: i, days }] : [];
  });
}

/** Her level "then", at the start of the period, and now. `then` is null if she had not used the skill yet. */
export function compareSkills({ games, inside, family }) {
  const sameFamily = (list) => list.filter((game) => familyOf(game) === family);
  const now = findLevels(sameFamily(games));
  const earlier = findLevels(sameFamily(games.slice(0, games.length - inside.length)));
  const first = {};
  for (const { skills } of sameFamily(inside)) {
    for (const skill of Object.keys(skills)) first[skill] ??= findLevels([{ skills: { [skill]: skills[skill] } }])[skill];
  }
  return Object.keys(SKILLS).filter((skill) => now[skill] !== undefined).map((skill) => ({
    skill, name: SKILLS[skill], then: earlier[skill] ?? first[skill] ?? now[skill], now: now[skill],
  }));
}

function summarise({ chosen, period, kindName, levels }) {
  const when = period === null ? 'Since you started,' : `In ${PERIODS.find(({ days }) => days === period).name}`;
  const next = findNextSkill(levels);
  const ending = next ? ` Your next skill is ${SKILLS_IN_SENTENCES[next]}.` : '';
  if (chosen.length === 0) return `No finished games of ${kindName} in this time. The cube is ready when you are.`;
  if (chosen.length < ENOUGH) {
    return `Still getting to know your style. You finished ${kindName} ${chosen.length === 1 ? 'once' : 'twice'} in this time.${ending}`;
  }
  const hasTimes = chosen.every(({ showsTime }) => showsTime);
  const key = hasTimes ? 'milliseconds' : 'turns';
  const say = (value) => (hasTimes ? timeToText(value) : turnsOf(Math.round(value)));
  // With six games or more we take three at each end, so one lucky game does not decide it.
  const group = chosen.length >= 6 ? 3 : 1;
  const average = (list) => list.reduce((sum, game) => sum + game[key], 0) / list.length;
  const [then, now] = [say(average(chosen.slice(0, group))), say(average(chosen.slice(-group)))];
  const what = `your ${kindName} ${hasTimes ? 'time' : 'number of turns'}`;
  const sentence = then === now ? `${what} stayed at ${now}` : `${what} went from ${then} to ${now}`;
  return `${when} ${sentence}.${ending}`;
}

/** The skill with the lowest level. Speed and time wait until the others are strong. */
export function findNextSkill(levels) {
  const top = LEVELS.length - 1;
  const order = Object.keys(SKILLS).filter((skill) => levels[skill] !== undefined && levels[skill] < top);
  const value = (skill) => levels[skill] + (['speed', 'underTime'].includes(skill) ? 2.5 : 0);
  return order.length > 0 ? order.reduce((low, skill) => (value(skill) < value(low) ? skill : low)) : null;
}
