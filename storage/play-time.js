// Adds up how long she plays each day. It only counts while she is really
// there: the page is showing and she has touched something lately.

import { dayOf } from '../coach/report.js';

const STILL_THERE = 2 * 60 * 1000; // Two minutes without touching anything means she has walked away.
const LONGEST_STEP = 15000; // A computer that was asleep must not count.
const REST = 10 * 60 * 1000; // After ten minutes away, her eyes and hands have rested.
const LONG_SESSION = 40 * 60 * 1000;
const NEXT_REMINDER = 25 * 60 * 1000;

export class PlayTime {
  constructor(saved) {
    this.days = Object.fromEntries(Object.entries(saved ?? {})
      .filter(([day, time]) => /^\d{4}-\d\d-\d\d$/.test(day) && Number.isFinite(time) && time > 0));
    this.lastTouch = -Infinity;
    this.lastCount = null;
    this.lastPlayed = null;
    this.session = 0; // How long she has played without a real break.
    this.breakAt = LONG_SESSION;
  }

  touch(now = Date.now()) {
    this.lastTouch = now;
  }

  /** Call this every few seconds. */
  count(isPlaying, now = Date.now()) {
    const passed = this.lastCount === null ? 0 : now - this.lastCount;
    this.lastCount = now;
    if (!isPlaying || passed <= 0 || passed > LONGEST_STEP || now - this.lastTouch > STILL_THERE) return;
    const day = dayOf(now);
    this.days[day] = Math.round((this.days[day] ?? 0) + passed);
    if (this.lastPlayed !== null && now - this.lastPlayed > REST) this.startSession();
    this.lastPlayed = now;
    this.session += passed;
  }

  startSession() {
    this.session = 0;
    this.breakAt = LONG_SESSION;
  }

  /** Is this a good time for Zib to suggest a short break? */
  get needsBreak() {
    return this.session >= this.breakAt;
  }

  /** Zib has said it. If she plays on, the next time is only much later. */
  breakWasSuggested() {
    this.breakAt = this.session + NEXT_REMINDER;
  }

  toSaveData() {
    return this.days;
  }
}
