// Opens the files in my-stuff, one by one and carefully. If one of them has a
// typing mistake, the game still starts: it uses its own reserve for that file,
// and it says which file needs care.
//
// Everything else in the game asks here for what is in my-stuff.

import { explainMistake } from './explain-mistake.js';
import { findTypingLine } from './find-typing-line.js';

export const FOLDER = 'my-stuff';
const NAMES = ['themes', 'messages', 'sounds', 'levels', 'badges', 'words', 'shortcuts', 'patterns', 'cubes'];

/** Gives { content, problem }. `content` has everything that the file exports, and is empty if it cannot open. */
export async function openFile(name) {
  const file = `${FOLDER}/${name}.js`;
  const address = new URL(`../${file}`, import.meta.url).href;
  try {
    return { content: await import(address), problem: null };
  } catch (error) {
    const { line, isMissing } = await findTypingLine(address, error);
    return { content: {}, problem: explainMistake({ file, error, line, isMissing }) };
  }
}

const opened = await Promise.all(NAMES.map(openFile));

/** { themes: { content, problem }, messages: ... } */
export const myFiles = Object.fromEntries(NAMES.map((name, i) => [name, opened[i]]));

/**
 * Let a reader check what is in a file. `read` gets the content and returns
 * { problems, ... }. If the file itself could not open, that is all there is to say.
 */
export function readMine(name, read) {
  const { content, problem } = myFiles[name];
  const result = read(content);
  return problem ? { ...result, problems: [problem] } : result;
}

/** What to say when a file has lost its list, for example because the list got another name. */
export const missingList = (file, list) => `${file}: I cannot find the list "${list}". Its first line should be: export const ${list} =`;
