// What Zib says in a hint on the Word Cube. The four steps are: what the line
// means, which box comes next, where that box is, and the turn.

import { AXIS_NUMBER, FACE_NAMES } from '../engine/faces.js';
import { readSide } from './boxes.js';

const COLUMNS = ['on the left', 'in the middle', 'on the right'];
const ROWS = { 3: ['top', 'middle', 'bottom'], 4: ['top', 'second', 'third', 'bottom'] };
const PLACES = ['first', 'second', 'third', 'last'];

/** What the box is called in a sentence: the letter S, or the word "love". */
export function nameOfBox({ carries }, text) {
  return carries === 'letter' ? `the letter ${text}` : `the word "${text}"`;
}

const capital = (text) => text[0].toUpperCase() + text.slice(1);

/** The first step of every hint: what does it mean? */
function askMeaning({ lines, isStory }, number) {
  return `${isStory ? 'What is this story about?' : 'What are we looking for?'} ${lines[number].meaning}`;
}

export function titleOf({ lines, carries, isStory, isSecret, found }, number) {
  if (isStory) return 'The story';
  const count = lines.length > 1 ? `${carries === 'letter' ? 'Word' : 'Sentence'} ${number + 1} of ${lines.length}` : 'Your line';
  return isSecret && !found[number] ? count : `${count}: ${lines[number].text}`;
}

/** Turning the whole cube, so that the middle box of the line faces her. */
export function describeHold(task, numbers, wishes, moves, cube) {
  const [number] = numbers;
  const text = task.lines[number].boxes[1];
  const box = nameOfBox(task, text);
  const centres = wishes.filter(({ position }) => position.filter(Boolean).length === 1);
  const held = cube.clone().turnAll(moves);
  const focus = held.pieces.filter(({ position }) => centres.some((wish) => String(wish.position) === String(position))).map(({ id }) => id);
  const look = task.isStory
    ? 'The middle boxes never leave their sides. Hold the cube so that they go around it like a belt, and stand up straight.'
    : `${capital(box)} sits in the middle of a side, and a middle box never leaves its side. Turn the whole cube until it faces you.`;
  return {
    kind: 'holdWords',
    stage: 'words',
    moves,
    focus,
    words: {
      title: titleOf(task, number),
      ask: askMeaning(task, number),
      next: task.isStory ? 'Start with the middle word of each sentence.' : `Start with the middle of the row: ${box}.`,
      look,
      why: 'Turning the whole cube mixes nothing. It only shows you another side.',
    },
  };
}

/** Bringing one box to its place, or a few that travel together. */
export function describeStep({ task, cube, turns, tokens, settled }) {
  const [first] = tokens[0].wish.texts;
  const { next, look } = tokens.length > 1 ? describeGroup(task, tokens) : describeBox(task, tokens[0].wish.texts);
  return {
    kind: 'bringBox',
    stage: 'words',
    moves: turns,
    focus: tokens.map(({ piece }) => piece.id),
    words: {
      title: titleOf(task, first.line), ask: askMeaning(task, first.line), next, look, why: explainTurns({ task, cube, turns, tokens, settled }),
      isHidden: (seen) => isHidden(task, seen, tokens),
    },
  };
}

/** She sees only three sides at once. Can she read none of these texts? */
function isHidden(task, seen, tokens) {
  const cells = FACE_NAMES.flatMap((side) => readSide(seen, task.boxes, side).flat().map((cell) => ({ ...cell, side })));
  return tokens.every(({ piece, wish }) => cells.every(({ side, pieceId, text }) => (
    pieceId !== piece.id || !['U', 'R', 'F'].includes(side) || wish.texts.every((each) => each.text !== text))));
}

function describeBox(task, texts) {
  const [first, second] = texts;
  const box = nameOfBox(task, first.text);
  if (!task.isStory) {
    const row = `${ROWS[task.size][first.row]} row`;
    const place = task.size === 3 ? `It belongs ${COLUMNS[first.column]} of the ${row}.` : `It belongs in the ${row}, in the ${PLACES[first.column]} place.`;
    return { next: `Next comes ${box}. ${place}`, look: `This box carries ${box}. ${place}` };
  }
  const isFirst = first.column === 0;
  const next = `Next comes ${box}. It is the ${isFirst ? 'first' : 'last'} word of sentence ${first.line + 1}.`;
  const middle = task.lines[first.line].boxes[1];
  return {
    next,
    look: second
      ? `This box carries two words: "${first.text}" and "${second.text}". It belongs where their two sentences meet.`
      : `This box carries ${box}. It belongs just ${isFirst ? 'left' : 'right'} of "${middle}".`,
  };
}

function describeGroup(task, tokens) {
  const names = namesOf(task, tokens);
  return { next: `Look for ${joinNames(names)}. They can travel together this time.`, look: `These boxes carry ${joinNames(names)}. They can travel together.` };
}

/** The texts on these boxes, each one once: S, or "love". */
function namesOf({ carries }, tokens) {
  const texts = tokens.flatMap(({ wish }) => wish.texts).map(({ text }) => (carries === 'letter' ? text : `"${text}"`));
  return [...new Set(texts)];
}

const joinNames = (names) => (names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);

/** One reason for each turn. They follow what the turn really does to the boxes. */
function explainTurns({ task, cube, turns, tokens, settled }) {
  const work = cube.clone();
  const names = namesOf(task, tokens);
  const isOne = names.length === 1;
  const isAway = () => settled.some(({ wish, piece }) => String(work.pieces[piece.id].position) !== String(wish.position));
  return turns.map((turn, i) => {
    const wasAway = isAway();
    const riders = tokens.filter(({ piece }) => turn.layers.includes(work.pieces[piece.id].position[AXIS_NUMBER[turn.axis]]));
    work.turn(turn);
    if (i === turns.length - 1) {
      return `Now ${joinNames(names)} ${isOne ? 'is' : 'are'} in the right place${wasAway ? ', and the others are back too' : ''}!`;
    }
    const others = !wasAway && isAway() ? ' A finished box steps aside, but it is coming back.' : '';
    const riding = namesOf(task, riders);
    if (riding.length === 0) return `This makes room.${others}`;
    return `${joinNames(riding)} ${riding.length === 1 ? 'rides' : 'ride'} along with this layer.${others}`;
  });
}

/** Used by the coach: "the word SUN" or "the story". */
export function nameOfLine({ carries, isStory, lines }, number) {
  if (isStory) return 'the story';
  return carries === 'letter' ? `the word ${lines[number].text}` : `"${lines[number].text}"`;
}
