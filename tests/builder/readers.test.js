import { test, check, checkEqual } from '../mini-test.js';
import { readCubes } from '../../builder/cube-list.js';
import { readLevels } from '../../builder/level-list.js';
import { readMessages } from '../../builder/message-list.js';
import { readMixingMoves, readMoves } from '../../builder/move-checks.js';
import { readPatterns } from '../../builder/pattern-list.js';
import { readShortcuts } from '../../builder/shortcut-list.js';
import { readTunes } from '../../builder/tune-list.js';
import { keyToCommand } from '../../controls/keyboard.js';
import { describeTurn } from '../../ui/lab-mode.js';

/** Each mistake is left out and explained, and the good one stays. */
function checkMistakes(read, good, mistakes) {
  for (const [words, item] of Object.entries(mistakes)) {
    const { list, problems } = read([good, item]);
    checkEqual(problems.length, 1, `${words}: ${problems}`);
    check(problems[0].includes(words), `"${words}" is not in: ${problems[0]}`);
    check(problems[0].startsWith('my-stuff/'), problems[0]);
    checkEqual(list.length, 1);
  }
}

test('Messages: a mistake is left out, and no list is ever empty', () => {
  const { lists, problems } = readMessages({ hello: ['Hi!', 5, '', 'x'.repeat(200)], helo: ['Hi'] });
  checkEqual(lists.hello, ['Hi!']);
  check(Object.values(lists).every((list) => list.length > 0));
  for (const words of ['hello, message 2', 'hello, message 3', 'has 200 letters', 'the list "helo"', '"solved" needs at least one']) {
    check(problems.some((problem) => problem.includes(words)), words);
  }
  check(readMessages(undefined).lists.solved.length === 1);
});

test('Tunes: mistakes are explained', () => {
  const good = { name: 'Good', notes: [['C5', 1]] };
  checkMistakes(readTunes, good, {
    'needs a name': { notes: [['C5', 1]] },
    'needs notes': { name: 'Quiet' },
    'note 2: "H5" is not a note I know': { name: 'Odd', notes: [['C5', 1], ['H5', 1]] },
    'needs a number from 1 to 8': { name: 'Long', notes: [['C5', 90]] },
    'with a comma after each one': { name: 'Commas', notes: [['C5', 1]['E5', 1]] },
    'is not a tune yet': undefined,
  });
  checkEqual(readTunes([]).list.length, 1);
});

test('Cubes: the levels always have theirs, and a 5x5 can join', () => {
  const cubes = [2, 3, 4].map((size) => ({ size, name: `Cube ${size}` }));
  checkEqual(readCubes([...cubes, { size: 5, name: 'Giant' }]).list.map(({ size }) => size), [2, 3, 4, 5]);
  checkEqual(readCubes([{ size: 5, name: 'Giant' }]).list.map(({ size }) => size), [2, 3, 4, 5]);
  for (const [words, cube] of Object.entries({ 'it says 9': { size: 9, name: 'Huge' }, 'already a cube': { size: 3, name: 'Again' }, 'needs a name': { size: 5 } })) {
    const { list, problems } = readCubes([...cubes, cube]);
    checkEqual(list.length, 3);
    check(problems[0].includes(words), problems[0]);
  }
});

test('Moves: only real moves that fit the cube', () => {
  checkEqual(readMoves("R U R'", 3).moves.length, 3);
  for (const [text, size, words] of [['R Q', 3, '"Q" is not a move I know'], ['M', 2, 'middle layer'], ['', 3, 'it needs moves'], ['R', 9, 'the size can be'], ['R '.repeat(61), 3, '61 moves']]) {
    check(readMoves(text, size).problem.includes(words), readMoves(text, size).problem);
  }
  check(readMixingMoves("R R'", 3).problem.includes('solved again'));
  check(readMixingMoves('x y', 3).problem.includes('solved again'));
});

test('Patterns and levels: mistakes are explained', () => {
  checkMistakes(readPatterns, { name: 'Dots', size: 3, moves: 'M E' }, {
    'needs a name': { size: 3, moves: 'M E' },
    'is not a move I know': { name: 'Odd', size: 3, moves: 'hello' },
    'the size can be 2, 3, 4': { name: 'No size', moves: 'R' },
  });
  checkMistakes(readLevels, { name: 'Good', size: 3, moves: 'R U' }, {
    'has this name already': { name: 'good', size: 2, moves: 'R' },
    'but not both': { name: 'Both', size: 3, moves: 'R', sentence: 'I like cubes.', meaning: 'x' },
    'needs a meaning': { name: 'Words', sentence: 'I like cubes.' },
    'needs exactly 3 words': { name: 'Words', sentence: 'I like big blue cubes.', meaning: 'x' },
    'too long for one box': { name: 'Words', sentence: 'I like dinosaurs.', meaning: 'x' },
  });
});

test('Shortcuts: only free keys, and Shift makes them go backwards', () => {
  checkMistakes(readShortcuts, { key: 't', name: 'Twist', moves: 'R U' }, {
    'already uses the key r': { key: 'r', name: 'R', moves: 'R' },
    'has the key T already': { key: 'T', name: 'Again', moves: 'R' },
    'needs one key': { key: 'tt', name: 'Two', moves: 'R' },
    'either moves or a button': { key: 'g', name: 'Nothing' },
    'I do not know the button "jump"': { key: 'g', name: 'Jump', button: 'jump' },
    'is not a move I know': { key: 'g', name: 'Odd', moves: 'jump' },
  });
  const { list, problems } = readShortcuts([{ key: 'G', name: 'Big cube only', moves: '2R' }]);
  checkEqual(problems, []);
  checkEqual(keyToCommand({ key: 'g' }, list), { do: 'shortcut', shortcut: list[0], reverse: false });
  checkEqual(keyToCommand({ key: 'G', shiftKey: true }, list).reverse, true);
  checkEqual(keyToCommand({ key: 'g', ctrlKey: true }, list), null);
  checkEqual(keyToCommand({ key: 'g', repeat: true }, list), null);
});

test('Every turn can be said in words', () => {
  checkEqual(describeTurn("R'"), 'The right side turns the other way.');
  checkEqual(describeTurn('M2'), 'The middle layer turns twice.');
  checkEqual(describeTurn('Uw'), 'The top side, together with the layer next to it, turns clockwise.');
  checkEqual(describeTurn("2F'"), 'A layer inside, next to the front side, turns the other way.');
  checkEqual(describeTurn('y'), 'The whole cube turns clockwise.');
});
