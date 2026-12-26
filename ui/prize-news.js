// Tells her about new badges, new themes and new bests: on the card after a
// puzzle, or with a short notice if no card comes.

import { findNewBests } from '../coach/bests.js';
import { countOf } from '../coach/words.js';
import { createIcon } from './icons.js';
import { make, makeButton } from './make.js';
import { drawMedal, drawSwatches } from './prizes-screen.js';

const BEST_WORDS = { milliseconds: 'your fastest time', turns: 'your fewest turns', hints: 'your fewest hints' };
const NOTHING = { badges: [], themes: [], bests: [] };

export class PrizeNews {
  constructor(game) {
    this.game = game;
    this.news = NOTHING;
  }

  /** Call this whenever she has finished something. `record` is the saved game, if there is one. */
  check(record = null) {
    const { prizes, facts, history } = this.game;
    const bests = record ? findNewBests(record, history.games).map((kind) => ({ kind, size: record.size })) : [];
    this.news = { ...prizes.check(facts), bests };
    this.isSeen = false;
    this.game.autosave();
  }

  /** Put the news in a box on a card. */
  draw(box) {
    const { badges, themes, bests } = this.news;
    this.isSeen = true;
    box.replaceChildren(
      ...bests.map(({ kind, size }) => line(createIcon('up'), `New best on the ${size}×${size}: ${BEST_WORDS[kind]}!`)),
      ...badges.map((badge) => line(drawMedal(badge), `New badge: ${this.game.table.words(badge.name)}`)),
      ...themes.map((theme) => line(drawSwatches(theme), `New theme: ${theme.name}`, this.createThemeButton(theme))),
    );
    box.hidden = box.children.length === 0;
  }

  createThemeButton({ id }) {
    const button = makeButton({ text: 'Put it on', onClick: () => {
      this.game.chooseTheme(id);
      button.textContent = 'It is on your cube!';
      button.disabled = true;
    } });
    return button;
  }

  /** She goes to another screen. If no card told her, a notice does. */
  leave() {
    const { badges, themes } = this.news;
    const parts = [badges.length > 0 && countOf(badges.length, 'new badge'), themes.length > 0 && countOf(themes.length, 'new theme')].filter(Boolean);
    if (!this.isSeen && parts.length > 0) this.game.notice(`You have ${parts.join(' and ')}! Look in My prizes.`);
    this.news = NOTHING;
  }
}

function line(picture, text, button = null) {
  return make('p', '', picture, make('b', '', text), button);
}
