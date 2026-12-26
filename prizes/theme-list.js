// Reads the themes from my-stuff/themes.js and checks them, so that a small
// mistake there never stops the game. A theme with a problem is left out.

import { missingList, myFiles, readMine } from '../builder/my-files.js';
import { findNeedsProblem } from './needs.js';

const FILE = 'my-stuff/themes.js';
const SIDES = { U: 'up', D: 'down', F: 'front', B: 'back', R: 'right', L: 'left' };
const isColour = (text) => /^#[0-9a-f]{6}$/i.test(text);

/** Used if my-stuff has no theme that works. */
const RESERVE = {
  name: 'Classic',
  body: '#17161d',
  words: { U: 'white', D: 'yellow', F: 'green', B: 'blue', R: 'red', L: 'orange' },
  stickers: { U: '#f7f5ef', D: '#ffcf1f', F: '#12a150', B: '#1d62e0', R: '#d8262f', L: '#ff7a14' },
};

/** Returns { list, problems }. The list keeps the order of the file, and each theme gets its id. */
export function readThemes(source = myFiles.themes.content.themes) {
  const list = [];
  const problems = source ? [] : [missingList(FILE, 'themes')];
  for (const [id, theme] of Object.entries(source ?? {})) {
    const problem = findThemeProblem(theme);
    if (problem) problems.push(`${FILE}, ${id}: ${problem}.`);
    else list.push({ id, ...theme });
  }
  if (!list.some(({ needs }) => !needs)) list.unshift({ id: 'classic', ...RESERVE });
  return { list, problems };
}

function findThemeProblem(theme) {
  if (typeof theme !== 'object' || theme === null) return 'this is not a theme yet';
  if (typeof theme.name !== 'string' || theme.name.trim() === '') return 'the theme needs a name';
  if (!isColour(theme.body)) return 'the body needs a colour, such as #17161d';
  for (const [side, name] of Object.entries(SIDES)) {
    const colour = theme.stickers?.[side];
    if (!isColour(colour)) return `the ${name} side (${side}) needs a colour, such as #ff7a14${colour === undefined ? '' : `. Now it says "${colour}"`}`;
    const word = theme.words?.[side];
    if (typeof word !== 'string' || word.trim() === '') return `the ${name} side (${side}) needs a word for its colour`;
  }
  return theme.needs === undefined ? null : findNeedsProblem(theme.needs);
}

export const themeList = readMine('themes', ({ themes }) => readThemes(themes));

/** The theme with this id, or the first one that is open from the start. */
export function findTheme(id, { list } = themeList) {
  return list.find((theme) => theme.id === id) ?? list.find(({ needs }) => !needs);
}
