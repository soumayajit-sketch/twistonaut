// The daily puzzle: the same for the whole day, and a new one tomorrow. We
// remember the days she finished one, and nothing else. A day without it costs
// nothing, and we never mention it.
//
// Days are written like "2026-03-09", in her own time zone.

import { createRandom } from '../engine/random.js';
import { DAILY_LEVELS } from './daily-levels.js';
import { LevelRun } from './level-run.js';

const isDay = (day) => /^\d{4}-\d\d-\d\d$/.test(day);

export function findDailyLevel(day) {
  const [year, month, date] = day.split('-').map(Number);
  return DAILY_LEVELS[new Date(Date.UTC(year, month - 1, date)).getUTCDay()];
}

/** The day itself is the seed, so everybody gets the same puzzle. */
export function startDaily(day) {
  return LevelRun.start(findDailyLevel(day), 'normal', createRandom(Number(day.replaceAll('-', ''))));
}

export class Daily {
  constructor(saved) {
    this.days = new Set((Array.isArray(saved?.days) ? saved.days : []).filter(isDay));
    this.day = isDay(saved?.day) ? saved.day : null;
    this.run = this.day && readRun(saved?.run);
  }

  get count() {
    return this.days.size;
  }

  isDone(day) {
    return this.days.has(day);
  }

  isUnderWay(day) {
    return this.day === day && Boolean(this.run) && this.run.puzzle.turns > 0;
  }

  /** The puzzle of this day. If she is in the middle of it, she carries on. */
  open(day) {
    if (this.day !== day || !this.run) this.startAgain(day);
    return this.run;
  }

  startAgain(day) {
    this.day = day;
    this.run = startDaily(day);
    return this.run;
  }

  /** She finished it. After midnight it still counts for the day it began. */
  finish() {
    this.days.add(this.day);
    this.run = null;
  }

  merge(other) {
    for (const day of other.days) this.days.add(day);
  }

  toSaveData() {
    return { days: [...this.days].sort(), day: this.day, run: this.run?.toSaveData() ?? null };
  }
}

function readRun(saved) {
  try {
    const run = saved ? LevelRun.fromSaveData(saved) : null;
    return run?.level.isDaily && !run.puzzle.isSolved ? run : null;
  } catch {
    return null; // A damaged puzzle simply starts again.
  }
}
