// Makes the Word Cube puzzles, always backwards: first the finished words go
// on a neat cube, and then real turns mix it. So every puzzle can be solved.

import { ALL_VIEWS, namesFrom } from '../controls/view-names.js';
import { Cube } from '../engine/cube.js';
import { FACE_NAMES } from '../engine/faces.js';
import { readMine } from '../builder/my-files.js';
import { pickRandom } from '../engine/random.js';
import { createScramble } from '../engine/scramble.js';
import { countTurns } from '../lessons/find-plan.js';
import { createBoxes, placeOn } from './boxes.js';
import { LIST_SIZES, readWordLists } from './word-lists.js';
import { WordTask } from './word-task.js';

const FRONT = namesFrom('U', 'F');
const RING = ['F', 'R', 'B', 'L'];
const LIST_FOR = { easy: 'easy', normal: 'medium', challenge: 'hard' };

// Boxes that are not part of the answer. These letters rarely make a word by
// accident, so nothing silly appears on the cube.
const OTHER_LETTERS = [...'BDHLPRVWXY'];
const LETTER_LISTS = ['letterWords', 'wordHunts', 'longWords'];
const OTHER_BOXES = { easy: 0.2, normal: 0.45, challenge: 1 }; // How much of the cube.

// How many turns the puzzle should be from its goal, for one line and for a story.
const LENGTHS = {
  rows: { easy: { mix: 2, from: 1, to: 3 }, normal: { mix: 4, from: 2, to: 5 }, challenge: { mix: 25, from: 5, to: 99 } },
  story: { easy: { mix: 3, from: 2, to: 5 }, normal: { mix: 6, from: 5, to: 12 }, challenge: { mix: 25, from: 9, to: 99 } },
};
const EACH_MORE_LINE = 3; // The next words are often half ready, so we do not ask for as much there.
const TRIES = 40;

export const wordLists = readMine('words', readWordLists);
const lastPicks = new Map();

/** A different one from last time, so that "New puzzle" is really new. */
function pickNew(list, name, random) {
  const others = list.filter((item) => item !== lastPicks.get(name));
  const picked = pickRandom(others.length > 0 ? others : list, random);
  lastPicks.set(name, picked);
  return picked;
}

/**
 * Makes a puzzle from one of the lists in my-stuff/words.js. Returns
 * { scramble, words }, where `words` is a WordTask.
 */
export function makeWordPuzzle(listName, difficulty, random = Math.random, { isReal = false } = {}) {
  const list = wordLists.lists[listName][LIST_FOR[difficulty]];
  return buildWordPuzzle(pickNew(list, listName + difficulty, random), { listName, difficulty, random, isReal, pool: list });
}

/** `pool` is the list that other boxes borrow their words from. */
export function buildWordPuzzle(item, { listName, difficulty, random = Math.random, isReal = false, pool = [item] }) {
  const kind = listName === 'stories' ? 'story' : 'rows';
  const carries = LETTER_LISTS.includes(listName) ? 'letter' : 'word';
  const boxes = createBoxes(LIST_SIZES[listName]);
  placeLines(boxes, item.lines, { isStory: kind === 'story', isEasy: difficulty === 'easy', random });
  addOthers(boxes, item.lines, { carries, difficulty, random, pool });
  const words = new WordTask({ ...item, kind, carries, boxes, isReal, isSecret: difficulty === 'challenge' });
  return { scramble: findScramble(words, LENGTHS[kind][difficulty], random), words };
}

function placeLines(boxes, lines, { isStory, isEasy, random }) {
  const size = lines[0].boxes.length;
  const everyRow = (isEasy ? ['F'] : FACE_NAMES).flatMap((side) => Array.from({ length: size }, (_, row) => [side, row]));
  const rows = isStory ? RING.map((side) => [side, 1]) : shuffle(everyRow, random);
  lines.forEach((line, i) => line.boxes.forEach((text, column) => { boxes[placeOn(...rows[i], column, size)] = text; }));
}

/** More boxes make it harder to find the right ones. The rest stay plain. */
function addOthers(boxes, lines, { carries, difficulty, random, pool }) {
  const borrowed = pool.flatMap((item) => item.lines).flatMap((line) => line.boxes);
  const others = carries === 'letter' ? [...OTHER_LETTERS, ...lines.flatMap((line) => line.boxes)] : [...new Set(borrowed)];
  const free = shuffle(boxes.flatMap((text, place) => (text === '' ? [place] : [])), random);
  let waiting = [];
  for (const place of free.slice(0, Math.round(boxes.length * OTHER_BOXES[difficulty]))) {
    if (waiting.length === 0) waiting = shuffle(others, random);
    boxes[place] = waiting.pop();
  }
}

/** Nothing may be readable at the start, from any side, and the length should fit the difficulty. */
function findScramble(words, { mix, from, to }, random) {
  const count = words.isStory ? 1 : words.lines.length;
  const wanted = { from: from + (count - 1) * EACH_MORE_LINE, to: to * count };
  for (let tries = 0; ; tries += 1) {
    const scramble = createScramble(words.size, { length: mix, random });
    const cube = new Cube(words.size).turnAll(scramble);
    if (isReadable(words, cube)) continue;
    if (tries >= TRIES) return scramble; // Very rare: then any length will do.
    const length = countWordTurns(words, cube);
    if (length >= wanted.from && length <= wanted.to) return scramble;
  }
}

/** Could she read a word, or a whole story, just by looking from another side? */
function isReadable(words, cube) {
  return ALL_VIEWS.some((names) => {
    const work = words.copy();
    const fresh = work.look(cube, names);
    return words.isStory ? work.isDone : fresh.length > 0;
  });
}

/** How many turns Zib's way takes from this cube. */
export function countWordTurns(words, cube, names = FRONT) {
  return countTurns(words.goal.plan(cube, names), words.size);
}

// The Free Writer's cube is laid out so that most rows already say something.
// Turning the layers mixes these little phrases into new ones.
const PHRASES = {
  U: ['joining', 'beforeNouns', 'who'],
  R: ['does', 'beforeNouns', 'things'],
  F: ['beforeNouns', 'describing', 'who'],
  D: ['describing', 'who', 'whereAndWhen'],
  L: ['does', 'joining', 'beforeNouns'],
  B: ['joining', 'beforeNouns', 'things'],
};

export function makeWriterBoxes(random = Math.random) {
  const boxes = createBoxes(3);
  const waiting = {}; // A word comes back only when all the others of its family are used.
  for (const [side, families] of Object.entries(PHRASES)) {
    for (const row of [0, 1, 2]) {
      families.forEach((family, column) => {
        if (!waiting[family]?.length) waiting[family] = shuffle([...new Set(wordLists.writer[family])], random);
        boxes[placeOn(side, row, column, 3)] = waiting[family].pop();
      });
    }
  }
  return boxes;
}

export function shuffle(list, random = Math.random) {
  const mixed = [...list];
  for (let i = mixed.length - 1; i > 0; i -= 1) {
    const other = Math.floor(random() * (i + 1));
    [mixed[i], mixed[other]] = [mixed[other], mixed[i]];
  }
  return mixed;
}
