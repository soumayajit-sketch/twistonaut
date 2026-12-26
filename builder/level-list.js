// Reads her own levels from my-stuff/levels.js and turns them into real ones,
// which work like the levels on the map. They have no lesson.

import { readSentence } from '../words/word-lists.js';
import { buildWordPuzzle, wordLists } from '../words/word-maker.js';
import { isText, readList } from './checks.js';
import { readMixingMoves } from './move-checks.js';
import { missingList, readMine } from './my-files.js';

const FILE = 'my-stuff/levels.js';
const WORDS_IN_A_ROW = { 3: 'sentences', 4: 'longSentences' };

/** The stars of a level are saved under this name, so a new name means a new level. */
const idFor = (name) => `my-${name.trim().toLowerCase().replace(/\s+/g, '-')}`;
export const isMyLevel = (id) => id.startsWith('my-');

/** Returns { list, problems }. */
export function readLevels(source) {
  if (!Array.isArray(source)) return { list: [], problems: [missingList(FILE, 'levels')] };
  const { list, problems } = readList(source, { file: FILE, what: 'level', findProblem: findLevelProblem });
  return { list: list.map(makeLevel), problems };
}

function findLevelProblem(level, others) {
  const { name, moves, size, sentence, meaning, goal } = level;
  if (!isText(name)) return 'the level needs a name.';
  if (others.some((other) => idFor(other.name) === idFor(name))) return 'another level has this name already.';
  if (goal !== undefined && !isText(goal)) return '"goal" needs some text between quote marks.';
  if (sentence === undefined) return readMixingMoves(moves, size).problem;
  if (moves !== undefined) return 'a level has moves or a sentence, but not both.';
  if (!isText(meaning)) return 'a sentence needs a meaning. It is the first hint that Zib gives.';
  try {
    readSentence(sentence, sizeFor(sentence));
    return null;
  } catch (problem) {
    return problem.message;
  }
}

/** Three words need a 3x3, and four words a 4x4. */
const sizeFor = (sentence) => (isText(sentence) && sentence.trim().split(/\s+/).length === 4 ? 4 : 3);

function makeLevel(level) {
  const shared = { id: idFor(level.name), world: 'My own level', title: level.name, isMine: true };
  return level.sentence === undefined ? { ...shared, ...makeCubeLevel(level) } : { ...shared, ...makeSentenceLevel(level) };
}

/** The moves mix the cube, and solving it is the goal. */
function makeCubeLevel({ size, moves, goal = 'Solve the cube' }) {
  return {
    size,
    goal,
    hints: 'shortest',
    isDone: (cube) => cube.isSolved(),
    makePuzzle: () => readMixingMoves(moves, size).moves,
  };
}

function makeSentenceLevel({ sentence, meaning, goal = 'Line up the words to make the sentence' }) {
  const size = sizeFor(sentence);
  const { text, boxes } = readSentence(sentence, size);
  const listName = WORDS_IN_A_ROW[size];
  const item = { lines: [{ boxes, text, meaning }], sentence: [0] };
  return {
    size,
    goal,
    hints: 'words',
    makePuzzle: (difficulty, random) => (
      // The other boxes carry words from words.js.
      buildWordPuzzle(item, { listName, difficulty, random, pool: [item, ...wordLists.lists[listName].medium] })),
  };
}

export const levelList = readMine('levels', ({ levels }) => readLevels(levels));
export const MY_LEVELS = levelList.list;
