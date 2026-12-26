import { test, check, checkEqual } from '../mini-test.js';
import { findProblems } from '../../builder/all-problems.js';
import { explainMistake } from '../../builder/explain-mistake.js';
import { openFile, readMine, myFiles } from '../../builder/my-files.js';
import { readThemes } from '../../prizes/theme-list.js';
import { readBadges } from '../../prizes/badge-list.js';
import { load } from './helpers.js';

const file = 'my-stuff/themes.js';

/** What we say about a file with this text. */
async function explain(text) {
  try {
    await load(text);
  } catch (error) {
    return explainMistake({ file, error, line: 7 });
  }
  return null;
}

test('Nothing in my-stuff needs care', () => checkEqual(findProblems(), []));

test('Typing mistakes get a friendly message with the file and the line', async () => {
  const samples = {
    'comma or a quote mark': "export const a = [\n  'one'\n  two',\n];",
    'quote mark is missing, or it is a curly': "export const a = [\n  'one,\n];",
    'put "..." around that text': "export const a = ['It's me'];",
    'I do not know the word Moon': 'export const a = { name: Moon };',
    'ran into each other': "export const a = [\n  ['a', 1]\n  ['b', 2]\n  ['c', 3],\n];",
    'Every { needs a }': "export const a = [{ name: 'x' },",
    'small typing mistake': 'export const a = { name: };',
  };
  for (const [words, text] of Object.entries(samples)) {
    const message = await explain(text);
    check(message?.startsWith('my-stuff/themes.js, near line 7: '), `No message for: ${text}`);
    check(message.includes(words), `"${words}" is not in: ${message}`);
    check(!/wrong|fail|bad|error/i.test(message), message);
  }
});

test('A file that is gone gets a message, and the game goes on', async () => {
  const { content, problem } = await openFile('not-there');
  checkEqual(content, {});
  check(problem.startsWith('my-stuff/not-there.js: I cannot find this file.'), problem);
});

test('If a file cannot open, that is the only message, and its reader still gives something to play with', () => {
  const before = myFiles.themes;
  myFiles.themes = { content: {}, problem: 'my-stuff/themes.js, near line 3: a comma is missing.' };
  const { list, problems } = readMine('themes', ({ themes }) => readThemes(themes ?? null));
  myFiles.themes = before;
  checkEqual(list.map(({ id }) => id), ['classic']);
  checkEqual(problems, ['my-stuff/themes.js, near line 3: a comma is missing.']);
});

test('A list with another name is noticed', () => {
  check(readThemes(null).problems[0].includes('I cannot find the list "themes"'));
  check(readBadges(null).problems[0].includes('I cannot find the list "badges"'));
});
