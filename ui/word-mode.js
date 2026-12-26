// Everything around the texts on the cube: it puts them on the boxes, shows
// the words she is looking for under the cube, and notices when she finds one.

import { make } from './make.js';

const find = (id) => document.getElementById(id);

export class WordMode {
  constructor(game, table) {
    this.game = game;
    this.table = table;
    this.task = null;
  }

  /** `task` is a WordTask, or null. The Free Writer has no task, only `texts` for the boxes. */
  open(task, texts = task) {
    this.task = task;
    this.texts = texts;
    this.names = null; // The first look is a quiet one.
    this.showTexts(texts);
    if (task) task.onFound = (number) => this.celebrate(number);
    this.draw();
  }

  /** Put texts on the cube: { boxes, isReal }, or null. A review borrows the cube like this for an older game. */
  showTexts(texts = this.texts) {
    this.table.picture.cubeView.showWords(texts);
  }

  /** Every step of a lesson begins fresh. */
  restart() {
    if (!this.task) return;
    this.task.found.fill(false);
    this.names = null;
    this.check();
    this.draw();
  }

  /** Read the cube after her turn. */
  turned() {
    if (this.task) this.check();
  }

  /** Runs on every frame, because rolling the cube can bring a word to the front. True if she looks from a new side. */
  looked() {
    const { spin } = this.table.picture;
    if (!this.task || !spin.isResting || this.names === spin.names.U + spin.names.F) return false;
    this.check();
    return true;
  }

  check() {
    const { names } = this.table.picture.spin;
    this.isQuiet = this.names === null;
    this.names = names.U + names.F;
    const before = String(this.task.found);
    this.task.look(this.table.player.session.cube, names);
    if (String(this.task.found) !== before) this.draw();
  }

  /** She has just built a word or a sentence. */
  celebrate(number) {
    if (this.isQuiet) return;
    const { round, puzzle } = this.game;
    const { picture: { spin, cubeView }, player, sounds } = this.table;
    const { pieceIds } = this.task.findLine(player.session.cube.seenWith(spin.names), number);
    cubeView.wordLayer.celebrate(pieceIds);
    sounds.found();
    if (['alone', 'test'].includes(round?.stage) && !puzzle.isSolved) puzzle.recording.addFound(number, spin.names, puzzle.clock.milliseconds);
  }

  // ---- The words under the cube ----

  draw() {
    const { task } = this;
    find('words').hidden = !task;
    if (!task) return;
    find('words').classList.toggle('story', task.isStory);
    find('words').replaceChildren(...task.sentence.map((part) => (
      typeof part === 'string' ? document.createTextNode(part) : this.drawLine(part))));
  }

  drawLine(number) {
    const { lines, found, isSecret } = this.task;
    const isFound = found[number];
    const isHidden = isSecret && !isFound;
    const text = isHidden ? onlyFirstLetters(lines[number].text) : lines[number].text;
    const line = make('span', isFound ? 'line found' : 'line', text);
    line.setAttribute('role', 'img');
    line.setAttribute('aria-label', isFound ? `${text}, found` : isHidden ? `A secret one, beginning with ${text[0]}` : `Find: ${text}`);
    return line;
  }
}

/** "Bees make honey." becomes "B _ _ _  m _ _ _  h _ _ _ _." */
export function onlyFirstLetters(text) {
  return text.split(' ').map((word) => word.replace(/(?<=\p{L})\p{L}/gu, '\u2009_')).join('\u2002');
}
