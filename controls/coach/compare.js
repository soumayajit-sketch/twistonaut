// Compares a game with her own earlier games, and only with games of the same
// kind. She is never compared with anybody else.

const ENOUGH = 3; // Earlier games needed before we speak of a change.
const LAST_GAMES = 5;
const STEADY = 0.1; // Within a tenth of the average counts as steady.

/** Skill levels belong to one family: a cube size, or the Word Cube, which is quite another job. */
export const familyOf = ({ size, words }) => (words ? 'words' : size);

/** Games are alike when the puzzle, size, difficulty and timing are the same. */
export function kindOf({ type, level, size, difficulty, isTimed, words }) {
  return [type, level ?? 'any', `${size}x${size}`, difficulty, isTimed ? 'timed' : 'untimed', ...(words?.isReal ? ['real'] : [])].join(' ');
}

/** The finished games of the same kind that came before this one, oldest first. */
export function findAlike(game, games) {
  return games.filter((other) => other.id !== game.id && other.result === 'solved'
    && other.finishedAt <= game.finishedAt && kindOf(other) === kindOf(game));
}

/** Returns { games, changes: [{ name, now, average, change }] }. `change` is 'up', 'steady' or 'down', and up is always better. */
export function compareWithBefore(game, games) {
  const alike = findAlike(game, games).slice(-LAST_GAMES);
  if (alike.length < ENOUGH) return { games: alike.length, changes: [] };
  const changes = [compareNumber('turns', game, alike)];
  if (game.showsTime) changes.push(compareNumber('milliseconds', game, alike.filter(({ showsTime }) => showsTime)));
  return { games: alike.length, changes: changes.filter(Boolean) };
}

function compareNumber(name, game, alike) {
  if (alike.length < ENOUGH) return null;
  const average = alike.reduce((sum, other) => sum + other[name], 0) / alike.length;
  const difference = (average - game[name]) / average;
  const change = Math.abs(difference) <= STEADY ? 'steady' : difference > 0 ? 'up' : 'down';
  return { name, now: game[name], average, change };
}
