// One timed test, from "Start" to the last puzzle. It knows the time that is
// left and how each puzzle went. It never draws anything.
//
// The time comes from the puzzle's own clock, which compares clock times and
// does not count frames. So it is right on a slow computer too, and it rests
// whenever the puzzle's clock rests.

import { createId } from '../coach/game-record.js';
import { LevelRun } from '../lessons/level-run.js';
import { isInTime } from './limits.js';

const NEARLY = { share: 0.2, atMost: 30000, atLeast: 5000 };
export const LOOKING_TIME = 15000; // Then the clock starts by itself.

export class TestRun {
  /** `limits` has one time for each puzzle, or [null] for a warm-up. */
  constructor({ test, puzzle, limits, random }) {
    Object.assign(this, { test, puzzle, limits, random });
    this.set = createId();
    this.isEnded = false; // She stopped, or the last puzzle is done.
    this.round = -1;
    this.games = []; // The records of the puzzles so far, null for one she did not begin.
    this.nextRound();
  }

  get rounds() {
    return this.limits.length;
  }

  get hasNextRound() {
    return this.round + 1 < this.rounds;
  }

  /** Make the next puzzle. */
  nextRound() {
    this.round += 1;
    this.limit = this.limits[this.round];
    this.isOver = false; // The time is up.
    this.run = LevelRun.start(this.puzzle.level, 'normal', this.random, { isReal: false });
    this.run.test = { kind: this.test.id, limit: this.limit, set: this.set, round: this.round, rounds: this.rounds };
    return this.run;
  }

  get used() {
    return this.run.puzzle.clock.milliseconds;
  }

  /** Never below zero. Null if there is no limit. */
  get left() {
    return this.limit === null ? null : Math.max(0, this.limit - this.used);
  }

  /** Near the end the clock turns amber. */
  get isNearly() {
    const { limit, left, isOver } = this;
    if (this.test.clock === 'quiet' || isOver) return false;
    return left <= Math.max(NEARLY.atLeast, Math.min(NEARLY.atMost, limit * NEARLY.share));
  }

  /** True once, at the moment the time is up. A solved cube has no clock any more. */
  checkTime() {
    if (this.isOver || this.limit === null || this.run.puzzle.isSolved || this.used < this.limit) return false;
    this.isOver = true;
    return true;
  }

  finishRound(game) {
    this.games[this.round] = game;
  }

  get inTime() {
    return this.games.filter((game) => game && game.test.limit !== null && isInTime(game)).length;
  }
}
