import { test, check, checkEqual } from '../mini-test.js';
import { readCubes } from '../../builder/cube-list.js';
import { readGuide, readPieces } from '../../builder/read-guide.js';
import { readLevels } from '../../builder/level-list.js';
import { readMessages } from '../../builder/message-list.js';
import { readPatterns } from '../../builder/pattern-list.js';
import { readShortcuts } from '../../builder/shortcut-list.js';
import { readTunes } from '../../builder/tune-list.js';
import { Cube } from '../../engine/cube.js';
import { parseMoves } from '../../engine/notation.js';
import { readBadges } from '../../prizes/badge-list.js';
import { readThemes } from '../../prizes/theme-list.js';
import { readWordLists } from '../../words/word-lists.js';
import { load, readText } from './helpers.js';

const MISSIONS = 'BUILD-IT-YOURSELF.md';

/** The lines of code in the answer to a mission. */
async function answersTo(mission) {
  const parts = readGuide(await readText(MISSIONS));
  const answer = parts.find(({ kind, title }) => kind === 'more' && title === `Answer to mission ${mission}`);
  return answer.parts.filter(({ kind }) => kind === 'code').map(({ text }) => text);
}

const atTheEnd = (text, lines) => text.replace(/\];\s*$/, `${lines}\n];\n`);

/** Does what a mission says to a copy of the file, and opens the copy. */
async function change(name, edit) {
  const text = await readText(`my-stuff/${name}.js`);
  const changed = edit(text);
  check(changed !== text, `Nothing changed in ${name}.js.`);
  return load(changed);
}

/** Most answers add one thing at the end of a list. */
async function addAtTheEnd(mission, name, read) {
  const [lines] = (await answersTo(mission)).slice(-1);
  const { list, problems } = read(await change(name, (text) => atTheEnd(text, lines)));
  checkEqual(problems, []);
  return list.at(-1);
}

test('A guide is read into parts', () => {
  const parts = readGuide('# Big\n\nHello\nyou.\n\n- one\n- two\n\n1. first\n\n```\na = 1\n\nb\n```\n\n![A cat](cat.svg)\n\n<details>\n<summary>Open me</summary>\n\nHidden\n\n</details>\n\n## End');
  checkEqual(parts, [
    { kind: 'title', level: 1, text: 'Big' }, { kind: 'text', text: 'Hello you.' }, { kind: 'list', items: ['one', 'two'] },
    { kind: 'steps', items: ['first'] }, { kind: 'code', text: 'a = 1\n\nb' }, { kind: 'picture', words: 'A cat', file: 'cat.svg' },
    { kind: 'more', title: 'Open me', parts: [{ kind: 'text', text: 'Hidden' }] }, { kind: 'title', level: 2, text: 'End' },
  ]);
  checkEqual(readPieces('Open `a.js` **now**!').map(({ kind }) => kind), ['plain', 'code', 'plain', 'strong', 'plain']);
});

test('Both guides are complete, and every file and picture in them is there', async () => {
  const missions = readGuide(await readText(MISSIONS));
  for (let i = 1; i <= 10; i += 1) {
    const place = missions.findIndex(({ kind, text }) => kind === 'title' && text.startsWith(`Mission ${i}:`));
    const { items } = missions[place + 1];
    checkEqual(items.map((item) => item.split(':**')[0]), ['**Goal', '**Open', '**Hint', '**Check it'], `Mission ${i}`);
    check((await answersTo(i)).length > 0, `Mission ${i} has no answer.`);
  }
  const how = readGuide(await readText('HOW-IT-WORKS.md'));
  const pictures = how.filter(({ kind }) => kind === 'picture');
  check(pictures.length >= 4);
  for (const { file } of pictures) check((await readText(file)).startsWith('<svg'), file);
  const texts = `${await readText(MISSIONS)} ${await readText('HOW-IT-WORKS.md')}`;
  for (const [, file] of texts.matchAll(/`([a-z0-9-]+\/[a-z0-9-]+\.js)`/g)) check((await readText(file)).includes('export'), file);
});

test('Mission 1: a pink side', async () => {
  const [line] = await answersTo(1);
  const { themes } = await change('themes', (text) => text.replace("      L: '#ff7a14',", line).replace("L: 'orange'", "L: 'pink'"));
  const { list, problems } = readThemes(themes);
  checkEqual(problems, []);
  checkEqual([list[0].stickers.L, list[0].words.L], ['#ff6fb5', 'pink']);
});

test('Mission 2: a new message', async () => {
  const [line] = await answersTo(2);
  const { lists, problems } = readMessages((await change('messages', (text) => text.replace('  lab: [\n', `  lab: [\n${line}\n`))).messages);
  checkEqual(problems, []);
  checkEqual(lists.lab[0], 'Beep! A new builder is here. Hello!');
});

test('Mission 3: a new theme', async () => {
  const [lines] = await answersTo(3);
  const { list, problems } = readThemes((await change('themes', (text) => text.replace('  candy: {', `${lines}\n\n  candy: {`))).themes);
  checkEqual(problems, []);
  checkEqual([list[1].id, list[1].needs], ['jungle', undefined]);
});

test('Missions 4 to 8 and 10: something new at the end of a list', async () => {
  checkEqual((await addAtTheEnd(4, 'sounds', ({ victoryTunes }) => readTunes(victoryTunes))).name, 'Happy frog');
  const level = await addAtTheEnd(5, 'levels', ({ levels }) => readLevels(levels));
  check(new Cube(3).turnAll(level.makePuzzle()).turnAll(parseMoves("L' F U' R'", 3)).isSolved(), 'The solution in the guide.');
  checkEqual((await addAtTheEnd(6, 'badges', ({ badges }) => readBadges(badges))).id, 'warm-hands');
  checkEqual((await addAtTheEnd(7, 'shortcuts', ({ shortcuts }) => readShortcuts(shortcuts))).key, 'g');
  const { size, moves } = await addAtTheEnd(8, 'patterns', ({ patterns }) => readPatterns(patterns));
  for (const face of ['U', 'R', 'F', 'D', 'L', 'B']) {
    const boxes = new Cube(size).turnAll(moves).readFace(face).flat().map(({ colour }) => colour);
    check(boxes.every((colour, i) => (i % 2 === 0) === (colour === boxes[0])), `${face} is a checkerboard.`);
  }
  checkEqual((await addAtTheEnd(10, 'cubes', ({ cubes }) => readCubes(cubes))).size, 5);
});

test('Mission 9: her own words', async () => {
  const [word] = await answersTo(9);
  const content = await change('words', (text) => {
    const [before, after] = text.split('export const sentences = {');
    return `${before}export const sentences = {${after.replace('  ],\n  hard: [', `${word}\n  ],\n  hard: [`)}`;
  });
  const { lists, problems } = readWordLists(content);
  checkEqual(problems, []);
  checkEqual(lists.sentences.medium.at(-1).lines[0].text, 'My dragon giggles.');
  const level = await addAtTheEnd(9, 'levels', ({ levels }) => readLevels(levels));
  checkEqual([level.title, level.hints], ['Secret letter', 'words']);
});

test('How it works: a turn swaps two numbers', () => {
  const cube = new Cube(3);
  const before = cube.pieces.map(({ position }) => position);
  cube.turnAll(parseMoves('R', 3));
  cube.pieces.forEach(({ position }, i) => {
    const [x, y, z] = before[i];
    checkEqual(position.map((n) => n || 0), x === 2 ? [x, z, -y || 0] : before[i]);
  });
});
