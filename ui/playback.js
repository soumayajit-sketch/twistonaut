// Plays a list of moves on a copy of a cube: play, pause, step, back, jump and
// speed. "Watch it solve" and the review both use it.

import { CubeSession } from '../engine/cube-session.js';

const TURN_TIMES = [1200, 850, 600, 380, 220]; // In milliseconds, from slow to fast.
let speed = 2; // Remembered until the page closes.

export class Playback {
  /** `cube` is how it starts. It is never changed. `onChange` runs whenever there is something new to show. */
  constructor({ table, cube, moves, onChange }) {
    Object.assign(this, { table, cube, moves, onChange });
    this.index = 0; // How many moves have been made.
    this.isPlaying = false;
    this.isMoving = false;
    this.isJumping = false;
  }

  get speed() {
    return speed;
  }

  get isAtEnd() {
    return this.index === this.moves.length;
  }

  useSpeed(number) {
    speed = number;
    this.table.setTurnTime(TURN_TIMES[number - 1]);
  }

  /** Show the cube after this many moves, straight away. */
  jumpTo(index) {
    clearTimeout(this.timer);
    this.isPlaying = false;
    this.index = index;
    const copy = new CubeSession(this.cube.size);
    copy.done = this.moves.slice(0, index);
    copy.cube = this.cube.clone().turnAll(copy.done);
    this.isJumping = true;
    this.table.player.dropWaitingTurns();
    this.table.player.open(copy);
  }

  togglePlay() {
    if (this.isPlaying) { this.pause(); return; }
    if (this.isAtEnd) this.jumpTo(0);
    this.isPlaying = true;
    this.forward();
    this.onChange();
  }

  pause() {
    clearTimeout(this.timer);
    if (!this.isPlaying) return;
    this.isPlaying = false;
    this.onChange();
  }

  forward() {
    if (this.isMoving || this.isAtEnd) return;
    this.isMoving = true;
    this.index += 1;
    this.table.player.turn(this.moves[this.index - 1]);
    this.onChange();
  }

  back() {
    if (this.isMoving || this.index === 0) return;
    this.isMoving = true;
    this.index -= 1;
    this.table.player.undo();
    this.onChange();
  }

  /** The game tells us when the cube has stopped moving. */
  turned({ kind }) {
    if (kind === 'open') this.isJumping = false;
    if (this.isJumping) return; // A turn from before the jump.
    this.isMoving = false;
    if (this.isAtEnd) this.isPlaying = false;
    clearTimeout(this.timer);
    if (this.isPlaying) this.timer = setTimeout(() => this.forward(), TURN_TIMES[speed - 1] * 0.7);
    this.onChange();
  }

  /** Stop, and give the cube on the table back. */
  close(session) {
    clearTimeout(this.timer);
    this.isPlaying = false;
    this.table.setTurnTime(null);
    this.table.player.dropWaitingTurns();
    this.table.player.hurryUp();
    this.table.player.open(session);
  }
}
