// How much time she gets. It comes only from her own games, by fixed rules:
//
//   1. Her average is the average of her last five finished games of the same
//      puzzle, with or without a clock. Games that Zib solved do not count.
//   2. The limit is her average times a "room" number. It starts at 1.5, which is
//      comfortable: half as much time again as she usually needs.
//   3. After a test she finished in time, the room gets a little smaller, but never below 1.1.
//   4. After two tests in a row that she did not finish in time, the room grows, up to 2.5.
//      So after a success the next limit is never longer, and after two misses it is always longer.
//   5. Until she has three results we use the puzzle's own first limit instead
//      of the average. The room number changes that one in the same way.
//
// The room is worked out again from her history each time, so there is nothing
// extra to save, and a backup brings it back by itself.

const LAST_RESULTS = 5;
export const ENOUGH_RESULTS = 3;
const ROOM = { start: 1.5, least: 1.1, most: 2.5, tighter: 0.93, easier: 1.25 };
const MISSES_BEFORE_EASIER = 2;
const STEP = 5000; // Limits are whole steps of five seconds.
const LEAST = 10000;

/** Finished by herself, with a time we can trust, on the ordinary puzzle of this level. */
export function findResults(games, levelId) {
  return games.filter(({ level, difficulty, result, hasTimes, help, words, milliseconds }) => (
    level === levelId && difficulty === 'normal' && result === 'solved' && hasTimes !== false && milliseconds > 0
    && help.move === 0 && help.watch === 0 && !words?.isReal));
}

/** { count, average }: how many results there are, and the average of the last five. It is null until there are three. */
export function findAverage(games, levelId) {
  const results = findResults(games, levelId);
  const last = results.slice(-LAST_RESULTS);
  const average = last.reduce((sum, { milliseconds }) => sum + milliseconds, 0) / last.length;
  return { count: results.length, average: results.length < ENOUGH_RESULTS ? null : Math.round(average) };
}

export const isInTime = ({ result, milliseconds, test }) => result === 'solved' && milliseconds <= test.limit;

/** How each earlier test of this kind went, oldest first: { outcome, limit }. `outcome` is 'inTime', 'missed' or 'between'. */
export function findOutcomes(games, testId, levelId) {
  const sets = new Map(); // The puzzles of one Pressure Test belong together.
  for (const game of games) {
    if (game.test?.kind !== testId || game.level !== levelId) continue;
    sets.set(game.test.set, [...(sets.get(game.test.set) ?? []), game]);
  }
  return [...sets.values()].map((set) => {
    const share = set.filter(isInTime).length / set[0].test.rounds;
    const first = set.find(({ test }) => test.round === 0) ?? set[0];
    return { outcome: share === 1 ? 'inTime' : share < 0.5 ? 'missed' : 'between', limit: first.test.limit };
  });
}

/** Returns { room, last }: `last` is 'tighter', 'easier' or 'same', from the newest test. */
export function findRoom(outcomes) {
  let room = ROOM.start;
  let last = 'same';
  let misses = 0;
  for (const { outcome } of outcomes) {
    last = 'same';
    misses = outcome === 'missed' ? misses + 1 : 0;
    if (outcome === 'inTime') {
      room = Math.max(ROOM.least, room * ROOM.tighter);
      last = 'tighter';
    }
    if (misses === MISSES_BEFORE_EASIER) {
      room = Math.min(ROOM.most, room * ROOM.easier);
      misses = 0;
      last = 'easier';
    }
  }
  return { room, last };
}

/**
 * The time for each puzzle of a test, in milliseconds, or [null] for a warm-up.
 * In Beat Yourself it is her average, or the first limit while there is none.
 */
export function findLimits({ test, puzzle, games }) {
  if (test.clock === 'quiet') return [null];
  const { average } = findAverage(games, puzzle.level.id);
  if (test.clock === 'average') return [average ?? puzzle.firstLimit];
  const outcomes = findOutcomes(games, test.id, puzzle.level.id);
  const { room, last } = findRoom(outcomes);
  const before = outcomes.at(-1)?.limit;
  let whole = average === null ? puzzle.firstLimit * (room / ROOM.start) : average * room;
  if (last === 'tighter') whole = Math.min(whole, before);
  if (last === 'easier') whole = Math.max(whole, before + STEP);
  return test.shares.map((share) => Math.max(LEAST, Math.ceil((whole * share) / STEP) * STEP));
}
