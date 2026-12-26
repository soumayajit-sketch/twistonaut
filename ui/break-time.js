// After a long session Zib suggests a short break. Only at a calm moment, never
// in the middle of a puzzle, and she decides.

import { isCardOpen, openCard } from './cards.js';
import { showGuide } from './guide.js';

const find = (id) => document.getElementById(id);

export class BreakTime {
  constructor(game) {
    this.game = game;
  }

  get isCalm() {
    const { screen, puzzle, activity } = this.game;
    if (document.hidden || isCardOpen() || activity) return false;
    return screen === 'play' ? !puzzle.hasGoal || puzzle.isSolved : ['home', 'map', 'challenge', 'prizes'].includes(screen);
  }

  /** Called every few seconds, and when a screen opens. */
  async check() {
    const { playTime } = this.game;
    if (!playTime.needsBreak || !this.isCalm) return;
    playTime.breakWasSuggested();
    find('break-text').textContent = `You have been twisting for about ${Math.round(playTime.session / 300000) * 5} minutes. Everything is saved.`;
    showGuide(find('break-guide'), 'breakTime');
    if (await openCard('break-card') === 'rest') this.game.showScreen('home');
  }
}
