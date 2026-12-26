// "My prizes": the themes for the cube and all the badges, with what to do for
// each one. Nothing here can be bought or lost.

import { badgeList } from '../prizes/badge-list.js';
import { countTowards, describeNeeds } from '../prizes/needs.js';
import { themeList } from '../prizes/theme-list.js';
import { SHAPES, lettersFor } from '../view/signs.js';
import { createIcon, fillButton } from './icons.js';
import { make } from './make.js';

const SIDES = ['U', 'D', 'F', 'B', 'R', 'L'];
const find = (id) => document.getElementById(id);
const dayName = (time) => new Date(time).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' });

export class PrizesScreen {
  constructor({ words, onBack, onTheme }) {
    Object.assign(this, { words, onTheme });
    fillButton(find('prizes-back'), 'back', 'Back');
    find('prizes-back').addEventListener('click', onBack);
  }

  /** `facts` are what the rules count: see prizes/needs.js. */
  show({ prizes, facts, theme, signs }) {
    Object.assign(this, { prizes, facts, theme, signs });
    const earned = badgeList.list.filter(({ id }) => prizes.hasBadge(id)).length;
    find('theme-list').replaceChildren(...themeList.list.map((each) => make('li', '', this.drawTheme(each))));
    this.drawWords();
    find('badge-count').textContent = `${earned} of ${badgeList.list.length}`;
    find('badge-list').replaceChildren(...badgeList.list.map((badge) => this.drawBadge(badge)));
  }

  drawTheme(theme) {
    const isOpen = this.prizes.hasTheme(theme);
    const isOn = theme.id === this.theme.id;
    const state = make('span', 'state', isOn ? 'On your cube now' : isOpen ? 'Put it on' : this.describe(theme));
    if (isOn || !isOpen) state.prepend(createIcon(isOn ? 'tick' : 'lock'));
    const card = make(isOpen ? 'button' : 'div', 'theme', drawSwatches(theme), make('b', '', theme.name), state);
    if (isOpen) {
      card.type = 'button';
      card.dataset.theme = theme.id;
      card.setAttribute('aria-pressed', String(isOn));
      card.addEventListener('click', () => {
        this.onTheme(theme.id);
        find('theme-list').querySelector(`[data-theme="${theme.id}"]`).focus(); // The cards are new now.
      });
    }
    return card;
  }

  /** What Zib calls the colours, and the sign of each one if she uses signs. */
  drawWords() {
    const { theme, signs } = this;
    const letters = lettersFor(theme);
    const sign = (side) => ({ shapes: ` ${SHAPES[side]}`, letters: ` ${letters[side]}` })[signs] ?? '';
    find('theme-words').replaceChildren(...SIDES.map((side) => {
      const patch = make('i', '');
      patch.style.background = theme.stickers[side];
      return make('li', '', patch, theme.words[side] + sign(side));
    }));
  }

  describe({ needs }) {
    const { now, goal } = countTowards(needs, this.facts);
    return `${describeNeeds(needs, this.words)}${goal > 1 ? ` (${now} of ${goal})` : ''}`;
  }

  drawBadge(badge) {
    const { id, name, how, needs } = badge;
    const isEarned = this.prizes.hasBadge(id);
    const { now, goal } = countTowards(needs, this.facts);
    const state = isEarned ? `Earned on ${dayName(this.prizes.badges[id])}` : goal > 1 ? `${now} of ${goal}` : '';
    return make('li', isEarned ? 'badge earned' : 'badge', drawMedal(badge),
      make('span', 'words', make('b', '', this.words(name)), make('span', '', how ?? describeNeeds(needs, this.words)), state && make('span', 'state', state)));
  }
}

/** The round picture of a badge. */
export function drawMedal({ icon }) {
  return make('span', 'medal', createIcon(icon));
}

/** The six colours on the plastic of the cube. */
export function drawSwatches({ body, stickers }) {
  const box = make('span', 'swatches', ...SIDES.map((side) => {
    const patch = make('i', '');
    patch.style.background = stickers[side];
    return patch;
  }));
  box.style.background = body;
  box.setAttribute('aria-hidden', 'true');
  return box;
}
