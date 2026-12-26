// The rules behind badges and themes. A rule is written in my-stuff, such as
// { stars: 12 } or { puzzles: 3, size: 2, noHints: true }.
//
// Every rule counts something she did, so a prize only comes from playing. The
// numbers can only go up, so nothing is ever lost.

import { countHints } from '../coach/report.js';
import { familyOf } from '../coach/compare.js';
import { isWholeSolve } from '../coach/bests.js';
import { findLevels } from '../coach/skill-rules.js';
import { countOf } from '../coach/words.js';
import { isMyLevel } from '../builder/level-list.js';
import { SIZES_TO_PLAY } from '../builder/cube-list.js';
import { isInTime } from '../challenge/limits.js';
import { findLevel, placeOfLevel } from '../lessons/worlds.js';
import { countSentences } from '../words/count-sentences.js';

const STRONG = 3;
const EXTRAS = ['size', 'whole', 'noHints', 'inTime', 'turnsUpTo', 'turnsFrom']; // Only together with `puzzles`.

/** What each rule counts. `facts` are { progress, games, dailies, written }. */
const COUNTERS = {
  stars: (facts) => starsOf(facts).reduce((sum, stars) => sum + stars, 0),
  threeStars: (facts) => starsOf(facts).filter((stars) => stars === 3).length,
  puzzles: ({ games }, needs) => games.filter((game) => game.result === 'solved' && fits(game, needs)).length,
  dailies: ({ dailies }) => dailies,
  sentences: ({ games, written }) => written + games.reduce((sum, { result, words }) => sum + (result === 'solved' ? countSentences(words) : 0), 0),
  strongSkills: ({ games }) => countStrongSkills(games),
};

/** The stars on the map. Those of her own levels are hers to keep, but she can make as many levels as she likes. */
function starsOf({ progress }) {
  return Object.entries(progress.levels).filter(([id]) => !isMyLevel(id)).map(([, { stars }]) => stars);
}

function fits(game, { size, whole, noHints, inTime, turnsUpTo = Infinity, turnsFrom = 0 }) {
  const { help } = game;
  return (!size || game.size === size)
    && (!whole || isWholeSolve(game))
    && (!noHints || countHints(help) + help.watch === 0)
    && (!inTime || (game.isTimed && isInTime(game)))
    && game.turns <= turnsUpTo && game.turns >= turnsFrom
    && help.move <= game.turns / 2; // Zib's own puzzles do not count.
}

function countStrongSkills(games) {
  const families = new Set(games.map(familyOf));
  const levels = [...families].flatMap((family) => Object.values(findLevels(games.filter((game) => familyOf(game) === family))));
  return levels.filter((level) => level >= STRONG).length;
}

/** How far she is: { now, goal, isDone }. */
export function countTowards(needs, facts) {
  if (needs.level) {
    const isDone = facts.progress.isDone(needs.level);
    return { now: isDone ? 1 : 0, goal: 1, isDone };
  }
  const [name, goal] = Object.entries(needs).find(([key]) => COUNTERS[key]);
  const now = Math.min(goal, COUNTERS[name](facts, needs));
  return { now, goal, isDone: now >= goal };
}

/** The rule as a sentence without a full stop, such as "Finish 3 puzzles on the 2×2 without hints". */
export function describeNeeds(needs, words = (text) => text) {
  if (needs.level) {
    const level = findLevel(needs.level);
    return `Finish ${placeOfLevel(level)}: ${words(level.title)}`;
  }
  const { stars, threeStars, puzzles, dailies, sentences, strongSkills } = needs;
  if (stars) return `Collect ${countOf(stars, 'star')}`;
  if (threeStars) return `Earn three stars on ${countOf(threeStars, 'level')}`;
  if (dailies) return `Finish the daily puzzle on ${countOf(dailies, 'day')}, whenever you like`;
  if (sentences) return `Make ${countOf(sentences, 'sentence')} on the Word Cube`;
  if (strongSkills) return `Reach "Strong" in ${strongSkills === 1 ? 'one skill' : countOf(strongSkills, 'skill')}`;
  return describePuzzles(needs, puzzles);
}

function describePuzzles({ size, whole, noHints, inTime, turnsUpTo, turnsFrom }, count) {
  const cube = size ? `${size}×${size}` : null;
  const many = (word) => (count === 1 ? `a ${word}` : countOf(count, word));
  const what = whole ? many(`whole mixed ${cube ?? 'cube'}`) : `${many('puzzle')}${cube ? ` on the ${cube}` : ''}`;
  return [
    `Finish ${what}`,
    noHints && 'without hints',
    inTime && 'in time, in a timed test',
    turnsUpTo && `in ${turnsUpTo} turns or fewer`,
    turnsFrom && `in ${turnsFrom} turns or more`,
  ].filter(Boolean).join(' ');
}

/** Checks a rule that somebody wrote. Returns what needs care, or null. */
export function findNeedsProblem(needs) {
  if (typeof needs !== 'object' || needs === null) return 'it needs a rule, such as { stars: 12 }';
  const unknown = Object.keys(needs).find((key) => key !== 'level' && !COUNTERS[key] && !EXTRAS.includes(key));
  if (unknown) return `I do not know the rule "${unknown}"`;
  const main = Object.keys(needs).filter((key) => key === 'level' || COUNTERS[key]);
  if (main.length !== 1) return 'it needs exactly one main rule, such as level, stars or puzzles';
  if (needs.level !== undefined) return findLevel(needs.level) ? null : `there is no level called "${needs.level}"`;
  if (!Number.isInteger(needs[main[0]]) || needs[main[0]] < 1) return `"${main[0]}" needs a whole number, 1 or more`;
  if (main[0] !== 'puzzles' && Object.keys(needs).length > 1) return `only "puzzles" can have more rules`;
  if (needs.size !== undefined && !SIZES_TO_PLAY.includes(needs.size)) return `the size can be ${SIZES_TO_PLAY.join(', ')}`;
  const number = ['turnsUpTo', 'turnsFrom'].find((key) => needs[key] !== undefined && !(needs[key] > 0));
  return number ? `"${number}" needs a number` : null;
}
