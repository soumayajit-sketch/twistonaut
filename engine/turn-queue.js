// Makes fast turns wait in line, so none is lost and two never overlap.
//
// `playTurn` does one turn and returns a promise that finishes when the turn
// has finished moving on screen.

export class TurnQueue {
  constructor(playTurn, onProblem = console.error) {
    this.playTurn = playTurn;
    this.onProblem = onProblem;
    this.waiting = [];
    this.isTurning = false;
    this.finished = Promise.resolve();
  }

  add(turn) {
    this.waiting.push(turn);
    if (!this.isTurning) this.finished = this.playAll();
  }

  /** Forget turns that have not started yet, for example when a new puzzle opens. */
  clear() {
    this.waiting = [];
  }

  /** Wait until every turn in the line is done. */
  whenFinished() {
    return this.finished;
  }

  async playAll() {
    this.isTurning = true;
    while (this.waiting.length > 0) {
      try {
        await this.playTurn(this.waiting.shift());
      } catch (problem) {
        // One turn with a problem must not freeze all the turns behind it.
        this.onProblem(problem);
      }
    }
    this.isTurning = false;
  }
}
