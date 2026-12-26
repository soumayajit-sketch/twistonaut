// Before a timed test: one slow breath if she wants it, then 3, 2, 1. The cube
// stays hidden until the end, so looking begins at the same moment every time.

import { isCardOpen } from './cards.js';

const SECOND = 1000;
const BREATH = [['Breathe in…', 4 * SECOND, 'in'], ['…and slowly out.', 5 * SECOND, 'out']];
const COUNT = ['3', '2', '1'].map((text) => [text, SECOND, 'count']);
const LONG_FRAME = 1500; // The page was asleep, so the step begins again.
const find = (id) => document.getElementById(id);

export class ReadyPlayer {
  constructor({ title, withBreath, onGo, onPause }) {
    Object.assign(this, { title, onGo, onPause });
    this.isShow = true; // The cube cannot be turned, and no clock runs.
    this.steps = [...(withBreath ? BREATH : []), ...COUNT];
  }

  begin() {
    find('ready').hidden = false;
    find('ready-title').textContent = this.title;
    find('ready-skip').onclick = () => this.goTo(this.steps.findIndex(([, , kind]) => kind === 'count'));
    this.goTo(0);
  }

  goTo(number) {
    const [text, , kind] = this.steps[number];
    this.number = number;
    this.since = performance.now();
    this.lastFrame = this.since;
    find('ready-text').textContent = text;
    find('ready').className = kind;
    find('ready-skip').hidden = kind === 'count';
  }

  /** Runs on every frame. */
  looked() {
    const now = performance.now();
    if (isCardOpen()) this.mustRepeat = true;
    if (this.mustRepeat || now - this.lastFrame > LONG_FRAME) {
      // After a pause she gets the whole countdown again.
      if (isCardOpen()) return;
      this.mustRepeat = false;
      this.goTo(this.steps[this.number][2] === 'count' ? this.steps.length - COUNT.length : this.number);
      return;
    }
    this.lastFrame = now;
    if (now - this.since < this.steps[this.number][1]) return;
    if (this.number + 1 < this.steps.length) this.goTo(this.number + 1);
    else this.onGo();
  }

  turned() {}

  togglePlay() {
    this.onPause();
  }

  close() {
    find('ready').hidden = true;
  }
}
