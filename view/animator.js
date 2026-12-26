// Plays movements over time. It only moves forward when `update` is called,
// so it works the same in the game and in tests.

export class Animator {
  constructor() {
    this.running = new Set();
    this.hurry = 1;
  }

  /** Calls `step` with 0 to 1 until the time is up. The promise finishes with it. */
  play(milliseconds, step) {
    if (milliseconds <= 0) {
      step(1);
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      this.running.add({ milliseconds, step, resolve, elapsed: 0 });
    });
  }

  update(milliseconds) {
    for (const movement of [...this.running]) {
      movement.elapsed += milliseconds * this.hurry;
      const progress = Math.min(1, movement.elapsed / movement.milliseconds);
      movement.step(progress);
      if (progress === 1) {
        this.running.delete(movement);
        movement.resolve();
      }
    }
  }
}
