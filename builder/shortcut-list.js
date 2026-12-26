// Reads her own keyboard shortcuts from my-stuff/shortcuts.js.

import { isGameKey } from '../controls/keyboard.js';
import { isText, readList } from './checks.js';
import { SIZES_TO_PLAY } from './cube-list.js';
import { readMoves } from './move-checks.js';
import { missingList, readMine } from './my-files.js';

const FILE = 'my-stuff/shortcuts.js';
const BUTTONS = ['scramble', 'newCube', 'hint', 'undo', 'redo', 'straighten', 'pause', 'help'];
const FREE_KEYS = [...'abcdefghijklmnopqrstuvwxyz'].filter((key) => !isGameKey(key));

/** Returns { list, problems }. Each one is { key, name, moves } or { key, name, button }. */
export function readShortcuts(source) {
  if (!Array.isArray(source)) return { list: [], problems: [missingList(FILE, 'shortcuts')] };
  const { list, problems } = readList(source, { file: FILE, what: 'shortcut', findProblem: findShortcutProblem });
  return { list: list.map((shortcut) => ({ ...shortcut, key: shortcut.key.toLowerCase() })), problems };
}

function findShortcutProblem({ key, name, moves, button }, others) {
  if (!isText(name)) return 'the shortcut needs a name. It is shown on the Help card.';
  if (!isText(key) || [...key].length !== 1) return "it needs one key, such as 't'.";
  if (isGameKey(key)) return `the game already uses the key ${key}. These letters are free: ${FREE_KEYS.join(', ')}.`;
  if (others.some((other) => other.key.toLowerCase() === key.toLowerCase())) return `another shortcut has the key ${key} already.`;
  if ((moves === undefined) === (button === undefined)) return 'it needs either moves or a button.';
  if (button !== undefined) return BUTTONS.includes(button) ? null : `I do not know the button "${button}". You can use: ${BUTTONS.join(', ')}.`;
  const tries = SIZES_TO_PLAY.map((size) => readMoves(moves, size).problem);
  return tries.includes(null) ? null : tries[1]; // Moves that fit at least one cube are fine.
}

export const shortcutList = readMine('shortcuts', ({ shortcuts }) => readShortcuts(shortcuts));
