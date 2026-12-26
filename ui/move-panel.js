// The move buttons. Pointing at one shows which layer it turns.

import { layerChoices } from '../controls/layer-choices.js';
import { createIcon } from './icons.js';

const WORDS = { U: 'Up', D: 'Down', L: 'Left', R: 'Right', F: 'Front', B: 'Back', M: 'Middle', E: 'Equator', S: 'Standing' };
const ENDINGS = [
  { mark: '', words: 'clockwise' },
  { mark: "'", words: 'the other way' },
  { mark: '2', words: 'twice' },
];
const WHOLE_CUBE = [
  { name: 'y', icon: 'left', words: 'left' },
  { name: "y'", icon: 'right', words: 'right' },
  { name: 'x', icon: 'up', words: 'up' },
  { name: "x'", icon: 'down', words: 'down' },
  { name: "z'", icon: 'rollLeft', words: 'over to the left' },
  { name: 'z', icon: 'rollRight', words: 'over to the right' },
];

const find = (id) => document.getElementById(id);

export class MovePanel {
  /** `onTurn` and `onPoint` get a move name such as "R'". onPoint(null) means "stop". */
  constructor({ onTurn, onPoint }) {
    this.onTurn = onTurn;
    this.onPoint = onPoint;
    find('whole-cube').append(...WHOLE_CUBE.map(({ name, icon, words }) => {
      const button = this.createMoveButton(name, `Turn the whole cube ${words}`);
      button.replaceChildren(createIcon(icon));
      return button;
    }));
  }

  showSize(size) {
    this.choices = layerChoices(size);
    find('layers').hidden = this.choices.length === 1;
    find('layers').replaceChildren(...this.choices.map(({ title }, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = title;
      button.addEventListener('click', () => this.chooseLayers(i));
      return button;
    }));
    this.chooseLayers(0);
  }

  /** She wants the buttons for these layers. */
  chooseLayers(number) {
    if (!this.choices[number]) return;
    this.herNumber = number;
    this.showLayers(number);
  }

  /** Zib's arrow shows a turn, so its button should be here. Without an arrow, her own choice comes back. */
  follow(name) {
    const base = name?.replace(/['2]$/, '');
    const number = [this.herNumber, ...this.choices.keys()].find((i) => !base || this.choices[i].moves.includes(base));
    if (number !== undefined && this.choices[number] !== this.choice) this.showLayers(number);
  }

  showLayers(number) {
    this.choice = this.choices[number];
    this.onPoint(null);
    [...find('layers').children].forEach((button, i) =>
      button.setAttribute('aria-pressed', String(i === number)));
    find('moves').replaceChildren(...this.choice.moves.map((name) => this.createRow(name)));
  }

  get isWide() {
    return this.choice.title === 'Wide';
  }

  createRow(name) {
    const row = document.createElement('div');
    row.className = 'move-row';
    const words = WORDS[name.replace(/[^A-Z]/g, '')];
    const title = document.createElement('span');
    title.textContent = words;
    row.append(title, ...ENDINGS.map((ending) =>
      this.createMoveButton(name + ending.mark, `${name + ending.mark}: ${words} layer, ${ending.words}`)));
    return row;
  }

  createMoveButton(name, description) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'move';
    button.textContent = name;
    button.dataset.move = name;
    button.setAttribute('aria-label', description);
    button.addEventListener('click', () => this.onTurn(name));
    for (const start of ['pointerenter', 'pointerdown', 'focus']) {
      button.addEventListener(start, () => this.onPoint(name));
    }
    for (const stop of ['pointerleave', 'pointercancel', 'blur']) {
      button.addEventListener(stop, () => this.onPoint(null));
    }
    return button;
  }
}
