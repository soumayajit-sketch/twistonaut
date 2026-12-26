// The Word Cube: letters and words on a 3x3, and on a 4x4 at the end.
//
// The levels work like the ones in world-1.js. New here:
//
//   lessonWords   the words on the cube during the lesson
//   glow          can also be a list of texts: the boxes that carry them light up
//   canBeReal     she can choose "Real stickers": see words/word-task.js
//   isWriter      there is no puzzle. She makes her own sentences
//
// The words for the puzzles come from my-stuff/words.js.

import { createBoxes, placeOn } from '../words/boxes.js';
import { makeWordPuzzle } from '../words/word-maker.js';
import { WordTask } from '../words/word-task.js';

/** Puts rows such as 'S U N' on the sides of a neat cube. A dot is a plain box. */
function lay(sides) {
  const size = sides.F.length;
  const boxes = createBoxes(size);
  for (const [side, rows] of Object.entries(sides)) {
    rows.forEach((row, r) => row.split(' ').forEach((text, c) => { boxes[placeOn(side, r, c, size)] = text === '.' ? '' : text; }));
  }
  return boxes;
}

const lesson = (kind, carries, lines, sentence, sides) => () => new WordTask({
  kind, carries, sentence, boxes: lay(sides), lines: lines.map((text) => ({ text, meaning: text, boxes: carries === 'letter' ? [...text] : text.replace('.', '').split(' ') })),
});
const puzzlesFrom = (listName) => (difficulty, random, options) => makeWordPuzzle(listName, difficulty, random, options);

export const worldWords = {
  name: 'Word Cube',
  size: 3,
  levels: [
    {
      id: 'words-1',
      title: 'Letter Row',
      goal: 'Spell the word in one row on the front',
      hints: 'words',
      canBeReal: true,
      makePuzzle: puzzlesFrom('letterWords'),
      lessonWords: lesson('rows', 'letter', ['SUN'], [0], {
        F: ['S U N', 'B . D', '. H .'], R: ['P . L', '. W .', 'D . B'], U: ['. R .', 'H . Y', 'L . V'], L: ['V . H', '. Y .', '. P .'], B: ['W . R', 'L . P', '. D .'], D: ['Y . B', '. V .', 'R . W'],
      }),
      lesson: [
        { say: 'This is the Word Cube! Many boxes carry a letter. Turn some layers, and watch: the letters always stand up straight for you.', task: 'turn' },
        { say: 'Press Undo until the front says SUN again.', task: 'tidy' },
        { say: 'S, U, N. A word goes from left to right, in one row of the side that faces you. All three rows are fine.', start: '', glow: ['S', 'U', 'N'] },
        { say: 'SUN has slid away to the side. Do U, and it comes back!', start: "U'", do: 'U' },
        { say: 'This time only N has left. It rode up with the right side. Do R\' to fetch it.', start: 'R', do: "R'" },
        { say: 'S and N are on corners, and U is on an edge. A corner always stays a corner, so look for corners when you need the end of the top row.', glow: ['S', 'U', 'N'] },
        { say: 'The box in the middle of a side never leaves its side. If you want to use the middle row, look for that box first.' },
      ],
    },
    {
      id: 'words-2',
      title: 'Word Hunt',
      goal: 'Find the words that the sentence needs',
      hints: 'words',
      canBeReal: true,
      makePuzzle: puzzlesFrom('wordHunts'),
      lessonWords: lesson('rows', 'letter', ['SUN', 'HOT'], ['The ', 0, ' is ', 1, '.'], {
        F: ['S U N', 'B . D', 'H O T'], R: ['P . L', '. W .', 'D . B'], U: ['. R .', 'H . Y', 'L . V'], L: ['V . H', '. Y .', '. P .'], B: ['W . R', 'L . P', '. D .'], D: ['Y . B', '. V .', 'R . W'],
      }),
      lesson: [
        { say: 'Look under the cube. A sentence is waiting there, and some of its words are missing.', start: "U' D" },
        { say: 'SUN is only one turn away. Do U!', do: 'U' },
        { say: "SUN has dropped into the sentence. It stays there, whatever you do next! Now HOT: it is in the bottom layer. Do D'.", do: "D'" },
        { say: 'The sentence is complete. In a real hunt you may find the words in any order you like.' },
        { say: 'Letters hide on all six sides. Look around the whole cube before your first turn: drag the sky.', task: 'look' },
      ],
    },
    {
      id: 'words-3',
      title: 'Sentence Row',
      goal: 'Line up three words to make the sentence',
      hints: 'words',
      canBeReal: true,
      makePuzzle: puzzlesFrom('sentences'),
      lessonWords: lesson('rows', 'word', ['Bees make honey.'], [0], {
        F: ['. fly .', 'Bees make honey', 'red . cats'], R: ['. . sing', 'the . .', '. moon .'], U: ['dogs . .', '. run .', '. . blue'], L: ['. . we', 'big . .', '. . .'], B: ['. eat .', '. . fish', 'my . .'], D: ['. . sky', '. . .', 'jam . .'],
      }),
      lesson: [
        { say: 'Now every box carries a whole word. Read the glowing row: Bees make honey.', start: '', glow: ['Bees', 'make', 'honey'] },
        { say: 'Who? Bees. Do what? Make. What? Honey. Most sentences are built just like that.', glow: ['Bees', 'make', 'honey'] },
        { say: 'A sentence begins with a capital letter. So the capital B tells you which box comes first!', glow: ['Bees'] },
        { say: '"make" is the middle box. It never leaves its side, so find it first and bring the others to it.', glow: ['make'] },
        { say: "\"honey\" rode up with the right side. Do R' to fetch it.", start: 'R', do: "R'" },
        { say: '"Bees" is one step away as well. Do L!', start: "L'", do: 'L' },
      ],
    },
    {
      id: 'words-4',
      title: 'Story Cube',
      goal: 'Put one sentence on each side',
      hints: 'words',
      makePuzzle: puzzlesFrom('stories'),
      lessonWords: lesson('story', 'word', ['The cat sleeps.', 'It dreams happily.'], [0, 1], {
        F: ['. . .', 'The cat sleeps', '. . .'], R: ['. . .', 'It dreams happily', '. . .'], U: ['. fish .', '. . .', '. . dog'], D: ['big . .', '. . run', '. . .'], B: ['. sings .', '. . .', '. . .'], L: ['. . .', '. . .', '. we .'],
      }),
      lesson: [
        { say: 'This cube tells a tiny story. The first sentence is on the front.', start: '', glow: ['The', 'cat', 'sleeps'] },
        { say: 'The next sentence is on the side to the right. A story goes round the cube like a belt.', glow: ['It', 'dreams', 'happily'] },
        { say: 'This edge belongs to both! It ends the first sentence and begins the second.', glow: ['sleeps'] },
        { say: "It has left its place. Do R' to bring it back.", start: 'R', do: "R'" },
        { say: 'Here it is in the top layer. First turn the top, and then let the right side fetch it.', start: "R U R' U'", do: "U R U' R'" },
        { say: 'Did you see it? One box stepped aside and came back. That is fine, as long as every sentence is there at the end.' },
        { say: 'Some sentences are at the back. Look around: drag the sky.', task: 'look' },
      ],
    },
    {
      id: 'words-5',
      title: 'Free Writer',
      goal: 'Write your own sentence',
      isWriter: true,
      lessonWords: lesson('rows', 'word', ['the brave robot'], [0], {
        F: ['the brave robot', 'my tiny cat', 'a happy dragon'], R: ['loves the moon', 'eats my cake', 'finds a book'], U: ['the owl sings', 'my friend draws', 'a star wants'],
        L: ['sees green cheese', 'makes funny boats', 'has quiet games'], B: ['with music today', 'in snow outside', 'on kites tonight'], D: ['shiny books here', 'magic cakes always', 'big games inside'],
      }),
      lesson: [
        { say: 'Here you are the writer! There is no puzzle to solve. You turn the cube until a row says something you like.', start: '', glow: ['the', 'brave', 'robot'] },
        { say: 'The top row says "the brave robot". In the real game, one press takes those words into your sentence.', glow: ['the', 'brave', 'robot'] },
        { say: 'And what does the robot do? Turn the top, and other words come to the front. Do U!', do: 'U' },
        { say: '"loves the moon"! Take that row too, and you have a sentence. You can also give it a capital letter and a full stop.', glow: ['loves', 'the', 'moon'] },
        { say: 'I do not check your sentence. You are the writer! I only ask a few questions: Who? Does what? Capital letter? Full stop?' },
      ],
    },
    {
      id: 'words-6',
      size: 4,
      title: 'Big Letter Row',
      goal: 'Spell a word with four letters on the 4×4',
      hints: 'words',
      canBeReal: true,
      makePuzzle: puzzlesFrom('longWords'),
      lessonWords: lesson('rows', 'letter', ['STAR'], [0], {
        F: ['S T A R', 'B . . D', '. H Y .', 'L . . P'], R: ['P . . L', '. W . .', '. . B .', 'D . . V'], U: ['. . . H', 'V . L .', '. . . .', 'X . D .'],
        L: ['. Y . .', 'H . . P', '. . V .', 'B . . .'], B: ['W . . L', '. P . .', '. . D .', 'X . . Y'], D: ['. B . .', '. . . W', 'V . H .', '. . . .'],
      }),
      lesson: [
        { say: 'The Word Cube has grown! A row has four boxes now, so our words have four letters.', start: '', glow: ['S', 'T', 'A', 'R'] },
        { say: 'STAR has slid away to the side. Do U, and it comes back!', start: "U'", do: 'U' },
        { say: "Here only A has left. An inner layer took it along. Do 2R' to bring it back: that is the second layer from the right.", start: '2R', do: "2R'" },
        { say: 'S and R are on corners, and T and A are on edges. A corner always stays a corner, also on this cube.', start: '', glow: ['S', 'R'] },
        { say: 'Something is new. These two boxes are centre pieces, and here they can leave their side! So the two middle rows are never fixed. Any row can hold your word.', glow: ['H', 'Y'] },
      ],
    },
    {
      id: 'words-7',
      size: 4,
      title: 'Big Sentence Row',
      goal: 'Line up four words on the 4×4',
      hints: 'words',
      canBeReal: true,
      makePuzzle: puzzlesFrom('longSentences'),
      lessonWords: lesson('rows', 'word', ['The moon shines bright.'], [0], {
        F: ['. fly . .', 'The moon shines bright', '. . cake .', 'my . . we'], R: ['. . sing .', '. . . home', 'red . . .', '. fish . .'], U: ['. . . big', '. run . .', '. . blue .', 'dogs . . .'],
        L: ['jam . . .', '. . owl .', '. . . .', '. game . .'], B: ['. . . eat', 'boat . . .', '. . kite .', '. . . .'], D: ['. tree . .', '. . . sky', '. . . .', 'fox . . .'],
      }),
      lesson: [
        { say: 'Four words make one sentence. Read the glowing row: The moon shines bright.', start: '', glow: ['The', 'moon', 'shines', 'bright'] },
        { say: 'Who? The moon. Does what? It shines. How? Bright. The fourth word tells us a little more.', glow: ['bright'] },
        { say: '"moon" and "shines" are on centre pieces. On your 3×3 the middle box never moved, but here an inner layer carried "shines" up. Do 2R\' to bring it back.', start: '2R', do: "2R'" },
        { say: '"bright" is on an edge, and it rode up with the right side. Do R\'.', start: 'R', do: "R'" },
        { say: 'Two things to look for: the capital letter comes first, and the full stop comes last. "bright" ends our sentence.', start: '', glow: ['The', 'bright'] },
      ],
    },
  ],
};
