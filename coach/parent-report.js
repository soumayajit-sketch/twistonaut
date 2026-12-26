// Works out the one-page report for a parent: what goes well, what is worth
// more practice, what changed, and what to play next. Every line comes from
// her saved games and the fixed rules in skill-rules.js. Nothing is guessed.

import { timeToText } from '../engine/stopwatch.js';
import { ALL_LEVELS, findLevel } from '../lessons/worlds.js';
import { familyOf, kindOf } from './compare.js';
import { compareSkills, countHints, dayOf, daysBetween, findKinds } from './report.js';
import { practiceFor } from './scorecard.js';
import { LEVELS } from './skill-rules.js';

const CONFIDENT = 2;
const STRONG = 3;
const MOST = { strengths: 4, improve: 3, changes: 6, numbers: 2 };
const ENOUGH_GAMES = 6; // Three at the start and three at the end, so one lucky game does not decide it.
const RACING = ['speed', 'underTime']; // Understanding comes before racing.
const DAY = 24 * 60 * 60 * 1000;

/** What each skill means, for somebody who has never solved a cube. */
export const SKILL_MEANS = {
  centres: 'building one-coloured centres on the 4×4',
  pairs: 'joining matching edge pieces into pairs on the 4×4',
  firstLayer: 'planning and building the first finished layer',
  middleLayer: 'placing the middle pieces without breaking the first layer',
  lastLayer: 'finishing the last layer with longer sequences',
  words: 'reading, finding and building words by turning the cube',
  sequences: 'remembering longer sequences and doing them to the end',
  savingMoves: 'thinking ahead, and solving without detours',
  noHints: 'solving alone, without asking for hints',
  speed: 'turning fluently, without long pauses',
  underTime: 'keeping calm while a clock is running',
};

const nameOfFamily = (family) => (family === 'words' ? 'Word Cube' : `${family}×${family}`);

/** `days` is her play time for each day, and `period` a number of days, or null for everything. */
export function makeParentReport({ games, days, progress, period = 30, now = Date.now() }) {
  const inside = games.filter(({ finishedAt }) => period === null || daysBetween(finishedAt, now) < period);
  const solved = inside.filter(({ result }) => result === 'solved');
  const firstDay = period === null ? '' : dayOf(now - (period - 1) * DAY);
  const played = Object.entries(days).filter(([day]) => day >= firstDay);
  const skills = findSkills(games, inside);
  const moved = skills.filter((each) => each.then !== each.now);
  return {
    from: period === null ? games[0]?.finishedAt ?? now : now - (period - 1) * DAY,
    to: now,
    facts: {
      days: played.length,
      playTime: played.reduce((sum, [, time]) => sum + time, 0),
      solved: solved.length,
      withoutHints: solved.filter(({ help }) => countHints(help) + help.watch === 0).length,
      levels: ALL_LEVELS.filter(({ id }) => progress.isDone(id)).length,
      allLevels: ALL_LEVELS.length,
    },
    strengths: skills.filter((each) => each.now >= CONFIDENT).sort((a, b) => b.now - a.now).slice(0, MOST.strengths),
    improve: findImprovements(skills),
    wentUp: moved.filter((each) => each.now > each.then).length,
    wentDown: moved.filter((each) => each.now < each.then).length,
    changes: moved.sort((a, b) => Math.abs(b.now - b.then) - Math.abs(a.now - a.then)).slice(0, MOST.changes), // The biggest ones, up or down.
    numbers: findNumbers(solved),
    nextLevel: progress.nextLevel(ALL_LEVELS),
  };
}

/** Every skill of every kind of cube she has played: { skill, name, means, cube, then, now, level }. */
function findSkills(games, inside) {
  const families = [...new Set(games.filter(({ result }) => result === 'solved').map(familyOf))];
  return families.flatMap((family) => compareSkills({ games, inside, family }).map((each) => ({
    ...each, family, cube: nameOfFamily(family), means: SKILL_MEANS[each.skill], level: LEVELS[each.now], levelThen: LEVELS[each.then],
  })));
}

/** The lowest skills first, and for each a practice level if there is a fitting one. */
function findImprovements(skills) {
  const value = ({ skill, now }) => now + (RACING.includes(skill) ? 2.5 : 0);
  return skills.filter(({ now }) => now < STRONG).sort((a, b) => value(a) - value(b)).slice(0, MOST.improve)
    .map((each) => ({ ...each, practice: findPractice(each) }));
}

function findPractice({ family, skill, now }) {
  const example = { 2: null, 3: { size: 3, stages: [] }, 4: { size: 4, stages: [] }, words: { words: true, size: 3, level: 'words-2' } }[family];
  const [id] = practiceFor(skill, now, example) ?? [];
  return id ? findLevel(id) : null;
}

/** For the kinds she played the most: the average of the first three games and of the last three. */
function findNumbers(solved) {
  return findKinds(solved).filter(({ count }) => count >= ENOUGH_GAMES).sort((a, b) => b.count - a.count).slice(0, MOST.numbers)
    .map(({ kind, example, count }) => {
      const games = solved.filter((game) => kindOf(game) === kind);
      const ends = [games.slice(0, 3), games.slice(-3)];
      const average = (key) => ends.map((list) => list.reduce((sum, game) => sum + game[key], 0) / list.length);
      const hasTimes = ends.flat().every(({ showsTime }) => showsTime);
      return {
        example, count, turns: average('turns').map((value) => String(Math.round(value))), time: hasTimes ? average('milliseconds').map(timeToText) : null,
      };
    });
}
