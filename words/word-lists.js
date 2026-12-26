// Reads the lists in my-stuff/words.js. A word that does not fit on the cube is
// left out, with a friendly message, so one slip never stops the game.

import { myFiles } from '../builder/my-files.js';

/** Letters in a word, and words in a sentence: one for each box of a row. */
export const LIST_SIZES = { letterWords: 3, wordHunts: 3, sentences: 3, stories: 3, longWords: 4, longSentences: 4 };
export const LONGEST_WORD = { 3: 7, 4: 6 }; // The boxes of a 4x4 are smaller.
const LINES = { easy: 2, medium: 3, hard: 4 }; // Sentences in a story.
const FAMILY_SIZE = 9;
const FILE = 'my-stuff/words.js';
const LEVELS = ['easy', 'medium', 'hard'];

const stop = (message) => { throw new Error(message); };
const isText = (value) => typeof value === 'string' && value.trim() !== '';
const show = (value) => (isText(value) ? `"${value}"` : 'An empty line');

/** "I love space." gives { boxes: ['I', 'love', 'space'], ending: '.' }. */
export function readSentence(text, size = 3) {
  if (!isText(text)) stop('a sentence is missing.');
  const [, body, ending] = text.trim().match(/^(.*?)([.!?]*)$/);
  const boxes = body.split(/\s+/);
  if (boxes.length !== size) stop(`"${text}" needs exactly ${size} words, and it has ${boxes.length}.`);
  boxes.forEach((word) => checkWordBox(word, text, size));
  return { text: text.trim(), boxes, ending };
}

function checkWordBox(word, where, size) {
  const most = LONGEST_WORD[size];
  if ([...word].length > most) stop(`"${word}" in "${where}" is too long for one box. The most is ${most} letters.`);
}

function readLetterWord(word, size) {
  if (!isText(word) || !/^\p{L}+$/u.test(word) || [...word].length !== size) stop(`${show(word)} needs exactly ${size} letters.`);
  return word.toUpperCase();
}

const readMeaning = (meaning, what) => (isText(meaning) ? meaning : stop(`"${what}" has no meaning yet.`));

function readHunt({ sentence, meanings }) {
  if (!isText(sentence)) stop('a sentence is missing.');
  const pieces = sentence.split(/\[([^\]]*)\]/); // Every second piece was inside brackets.
  const words = pieces.filter((_, i) => i % 2 === 1).map((word) => readLetterWord(word, 3));
  if (words.length === 0) stop(`"${sentence}" has no word in [square brackets].`);
  if (words.length > 6) stop(`"${sentence}" has more words in brackets than the cube has room for. The most is 6.`);
  if (new Set(words).size < words.length) stop(`"${sentence}" has the same word in brackets twice.`);
  if (meanings?.length !== words.length) stop(`"${sentence}" needs ${words.length === 1 ? 'one meaning' : `${words.length} meanings`}, one for each word in brackets.`);
  return {
    lines: words.map((word, i) => ({ boxes: [...word], text: word, meaning: readMeaning(meanings[i], word) })),
    sentence: pieces.map((piece, i) => (i % 2 === 1 ? (i - 1) / 2 : piece)).filter((piece) => piece !== ''),
  };
}

function readStory({ sentences, meaning }, difficulty) {
  if (sentences?.length !== LINES[difficulty]) stop(`a story in "${difficulty}" needs ${LINES[difficulty]} sentences.`);
  const lines = sentences.map((text) => readSentence(text)).map(({ text, boxes }) => ({ boxes, text, meaning: readMeaning(meaning, text) }));
  if (new Set(lines.map(({ text }) => text)).size < lines.length) stop(`"${sentences[0]}" is in a story with the same sentence twice.`);
  return { lines, sentence: lines.map((_, i) => i) };
}

const oneWord = (size) => ({ word, meaning }) => ({
  lines: [{ boxes: [...readLetterWord(word, size)], text: word.toUpperCase(), meaning: readMeaning(meaning, word) }], sentence: [0],
});

const oneSentence = (size) => ({ sentence, meaning }) => {
  const { text, boxes } = readSentence(sentence, size);
  return { lines: [{ boxes, text, meaning: readMeaning(meaning, text) }], sentence: [0] };
};

const READERS = {
  letterWords: oneWord(LIST_SIZES.letterWords),
  wordHunts: readHunt,
  sentences: oneSentence(LIST_SIZES.sentences),
  stories: readStory,
  longWords: oneWord(LIST_SIZES.longWords),
  longSentences: oneSentence(LIST_SIZES.longSentences),
};

/**
 * Returns { lists, writer, problems }. lists.sentences.easy is a list of
 * { lines, sentence }, ready for the puzzle maker.
 */
export function readWordLists(source = myFiles.words.content) {
  const problems = [];
  const tryTo = (where, read) => {
    try { return read(); } catch (problem) {
      problems.push(`${FILE}, ${where}: ${problem.message}`);
      return null;
    }
  };
  const lists = {};
  for (const [name, read] of Object.entries(READERS)) {
    lists[name] = {};
    for (const difficulty of LEVELS) {
      const mine = source[name]?.[difficulty];
      const items = Array.isArray(mine) ? mine : [];
      lists[name][difficulty] = items.map((item) => tryTo(`${name}, ${difficulty}`, () => read(item ?? {}, difficulty))).filter(Boolean);
      if (lists[name][difficulty].length === 0) {
        problems.push(`${FILE}, ${name}, ${difficulty}: this list has nothing to play with yet.`);
        lists[name][difficulty] = [reserveFor(name, difficulty)];
      }
    }
  }
  const writer = Object.fromEntries(Object.entries(FAMILIES).map(([name, reserve]) => {
    const mine = Array.isArray(source.writerWords?.[name]) ? source.writerWords[name] : [];
    const words = mine.filter((word) => tryTo(`writerWords, ${name}`, () => {
      if (!isText(word) || /\s/.test(word.trim())) stop(`"${word}" needs to be one word.`);
      checkWordBox(word, name, 3);
      return true;
    }));
    if (words.length < FAMILY_SIZE) problems.push(`${FILE}, writerWords, ${name}: this list needs at least ${FAMILY_SIZE} words, and it has ${words.length}.`);
    return [name, words.length < FAMILY_SIZE ? [...words, ...reserve.split(' ')].slice(0, FAMILY_SIZE) : words];
  }));
  return { lists, writer, problems };
}

// ---- Something to play with if a list is empty ----

const STORY = ['The cat sleeps.', 'It dreams happily.', 'The dog barks.', 'We laugh loudly.'];

function reserveFor(name, difficulty) {
  return READERS[name]({
    letterWords: { word: 'sun', meaning: 'It is the star that warms our planet.' },
    wordHunts: { sentence: 'The [sun] is [hot].', meanings: ['It is the star that warms our planet.', 'It is the opposite of cold.'] },
    sentences: { sentence: 'I love space.', meaning: 'It tells how you feel about the stars and planets.' },
    longWords: { word: 'moon', meaning: 'It is the round light in the night sky.' },
    longSentences: { sentence: 'The moon shines bright.', meaning: 'It tells about a round light at night.' },
    stories: { sentences: STORY.slice(0, LINES[difficulty]), meaning: 'It is a day with pets.' },
  }[name], difficulty);
}

const FAMILIES = {
  who: 'cat dog robot girl boy star panda friend queen',
  does: 'loves sees finds makes eats has likes wants hugs',
  things: 'cake moon book song game kite hat boat flower',
  describing: 'big tiny happy brave shiny funny green quiet kind',
  beforeNouns: 'the a my your our this that every one',
  joining: 'and with is on in near under like for',
  whereAndWhen: 'here today outside tonight slowly always again home inside',
};
