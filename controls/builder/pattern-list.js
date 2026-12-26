// Reads the cube patterns from my-stuff/patterns.js.

import { isText, readList } from './checks.js';
import { readMixingMoves } from './move-checks.js';
import { missingList, readMine } from './my-files.js';

const FILE = 'my-stuff/patterns.js';

/** Returns { list, problems }. Each one in the list is { name, size, moves }, with real moves. */
export function readPatterns(source) {
  if (!Array.isArray(source)) return { list: [], problems: [missingList(FILE, 'patterns')] };
  const { list, problems } = readList(source, {
    file: FILE,
    what: 'pattern',
    findProblem: ({ name, size, moves }) => (isText(name) ? readMixingMoves(moves, size).problem : 'the pattern needs a name.'),
  });
  return { list: list.map(({ name, size, moves }) => ({ name, size, moves: readMixingMoves(moves, size).moves })), problems };
}

export const patternList = readMine('patterns', ({ patterns }) => readPatterns(patterns));
