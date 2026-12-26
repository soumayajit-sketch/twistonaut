// Does a clock change how she plays? It compares her last games of one puzzle
// with a time limit and without one. Only her own games, and only real numbers.

const LAST_GAMES = 5;
export const ENOUGH_GAMES = 3;
const STEADY = 0.1; // Within a tenth counts as the same.

const average = (games, valueOf) => games.reduce((sum, game) => sum + valueOf(game), 0) / games.length;
const countTakenBack = ({ events }) => events.filter(([, kind]) => kind === 'undo').length;

function describe(games) {
  const last = games.slice(-LAST_GAMES);
  if (last.length === 0) return { games: 0 };
  return {
    games: games.length,
    turns: average(last, ({ turns }) => turns),
    takenBack: average(last, countTakenBack),
    milliseconds: average(last, ({ milliseconds }) => milliseconds),
  };
}

/**
 * Returns { calm, timed, change }. `change` is about her turns, because that
 * is how carefully she plays: 'same', 'more' or 'fewer' with a clock. It is
 * null until there are three games of both.
 */
export function comparePressure(results) {
  const calm = describe(results.filter(({ isTimed }) => !isTimed));
  const timed = describe(results.filter(({ isTimed }) => isTimed));
  if (calm.games < ENOUGH_GAMES || timed.games < ENOUGH_GAMES) return { calm, timed, change: null };
  const difference = (timed.turns - calm.turns) / calm.turns;
  return { calm, timed, change: Math.abs(difference) <= STEADY ? 'same' : difference > 0 ? 'more' : 'fewer' };
}

export function describePressure({ calm, timed, change }) {
  if (change === null) {
    const missing = [[calm, 'without a clock'], [timed, 'with a clock']].filter(([{ games }]) => games < ENOUGH_GAMES)
      .map(([{ games }, how]) => `${ENOUGH_GAMES - games} more ${how}`);
    return `Still getting to know your style: ${missing.join(' and ')}, and I can compare.`;
  }
  return {
    same: 'A clock does not change how carefully you turn. You stay cool!',
    more: 'With a clock you use more turns. One slow breath, and one look before each turn, can help.',
    fewer: 'With a clock you use fewer turns. A little race wakes you up!',
  }[change];
}
