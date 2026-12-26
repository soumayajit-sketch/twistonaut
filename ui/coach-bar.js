// Zib's bar under the cube: a few words and a few buttons. Lessons, hints and
// "Watch it solve" all use it, so help always looks and works the same.

import { drawGuide, pickMessage } from './guide.js';
import { fillButton } from './icons.js';

const find = (id) => document.getElementById(id);

export class CoachBar {
  constructor() {
    this.box = find('coach');
    this.slider = this.box.querySelector('input');
    this.slider.addEventListener('input', () => this.onSpeed?.(Number(this.slider.value)));
    drawGuide(find('coach-zib'));
    window.addEventListener('resize', () => this.forgetHeight());
  }

  /**
   * `buttons` and `ways` are lists of { text, icon, onClick, isMain, isOff, isChosen }.
   * `move` is a move name to show in large letters. `speed` shows the slider.
   */
  show({ title = '', text, move = '', buttons = [], ways = [], speed = null, onSpeed = null }) {
    const hadFocus = this.box.contains(document.activeElement) ? document.activeElement.textContent : null;
    this.box.hidden = false;
    this.box.classList.remove('thinking');
    find('coach-title').textContent = title;
    this.setText(text, move);
    find('coach-buttons').replaceChildren(...buttons.map(createButton));
    find('coach-ways').hidden = ways.length === 0;
    find('coach-ways').replaceChildren(...ways.map(createButton));
    this.box.querySelector('#coach-speed').hidden = speed === null;
    if (speed !== null && document.activeElement !== this.slider) this.slider.value = speed;
    this.onSpeed = onSpeed;
    this.keepHeight(speed !== null);
    if (hadFocus !== null) this.keepFocus(hadFocus);
  }

  // The cube fills the space above the bar. If the bar shrank and grew with
  // every sentence, the cube would keep jumping, so the bar only ever grows.
  keepHeight(isWatching) {
    if (this.wasWatching !== isWatching) this.forgetHeight();
    this.wasWatching = isWatching;
    this.height = Math.max(this.height ?? 0, this.box.offsetHeight);
    this.box.style.minHeight = `${this.height}px`;
  }

  forgetHeight() {
    this.height = 0;
    this.box.style.minHeight = '';
  }

  setText(text, move) {
    const parts = [text];
    if (move) {
      const name = document.createElement('b');
      name.textContent = move;
      parts.unshift(name);
    }
    find('coach-text').replaceChildren(...parts);
  }

  // New buttons replace the old ones, and someone using only the keyboard
  // must not have to start again from the top of the page.
  keepFocus(text) {
    if (document.activeElement === this.slider) return;
    const buttons = [...find('coach-buttons').children].filter((button) => !button.disabled);
    (buttons.find((button) => button.textContent === text) ?? buttons[0])?.focus();
  }

  think() {
    this.show({ text: pickMessage('thinking') });
    this.box.classList.add('thinking');
  }

  hide() {
    this.forgetHeight();
    this.box.hidden = true;
  }
}

function createButton({ text, icon, onClick, isMain = false, isOff = false, isChosen }) {
  const button = document.createElement('button');
  if (icon) fillButton(button, icon, text);
  else button.textContent = text;
  button.type = 'button';
  button.classList.toggle('main', isMain);
  button.disabled = isOff;
  if (isChosen !== undefined) button.setAttribute('aria-pressed', String(isChosen));
  button.addEventListener('click', onClick);
  return button;
}
