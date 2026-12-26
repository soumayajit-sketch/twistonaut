// Her own best games for each cube size. Only whole mixed cubes count, because
// a level that starts nearly finished would always win.

import { findLevel } from '../lessons/worlds.js';
import { countHints } from './report.js';

/** She solved a whole mixed cube: in free play, or in the boss level of a world. */
export function isWholeSolve({ result, type, level, difficulty, words }) {
  if (result !== 'solved' || words) return false;
  return type === 'free' || (difficulty !== 'easy' && Boolean(findLevel(level)?.isBoss));
}

const hintsOf = ({ help }) => countHints(help) + help.watch;
/** For time and turns, Zib must not have made any of them or shown the whole way. */
const isOwnWork = ({ help }) => help.move === 0 && help.watch === 0;

const KINDS = {
  milliseconds: { counts: (game) => isOwnWork(game) && game.showsTime, value: (game) => game.milliseconds },
  turns: { counts: isOwnWork, value: (game) => game.turns },
  hints: { counts: () => true, value: hintsOf },
};

/** { 2: { milliseconds: { value, finishedAt }, turns: ..., hints: ... }, 3: ..., 4: ... }. Null where there is none yet. */
export function findBests(games) {
  const whole = games.filter(isWholeSolve);
  const sizes = new Set([2, 3, 4, ...whole.map(({ size }) => size)]);
  return Object.fromEntries([...sizes].map((size) => {
    const mine = whole.filter((game) => game.size === size);
    return [size, Object.fromEntries(Object.entries(KINDS).map(([kind, { counts, value }]) => {
      const best = mine.filter(counts).reduce((low, game) => (low && value(low) <= value(game) ? low : game), null);
      return [kind, best && { value: value(best), finishedAt: best.finishedAt }];
    }))];
  }));
}

/** Which of her bests did this game beat? A first game has nothing to beat. */
export function findNewBests(game, games) {
  if (!isWholeSolve(game)) return [];
  const before = findBests(games.filter(({ id, finishedAt }) => id !== game.id && finishedAt <= game.finishedAt))[game.size] ?? {};
  return Object.entries(KINDS)
    .filter(([kind, { counts, value }]) => before[kind] && counts(game) && value(game) < before[kind].value)
    .map(([kind]) => kind);
}
