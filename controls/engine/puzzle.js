// One cube she is working on: the cube itself, its clock, a recording of what
// she does, and whether she has solved it.

import { Recording } from '../coach/recording.js';
import { CubeSession } from './cube-session.js';
import { isWholeCubeTurn } from './move.js';
import { movesToText } from './notation.js';
import { Stopwatch } from './stopwatch.js';

export class Puzzle {
  constructor(size, now) {
    this.session = new CubeSession(size);
    this.clock = new Stopwatch(0, now);
    this.recording = new Recording(size);
    this.isSolved = false;
    this.isStarted = false; // A timed test starts the clock even without a turn.
    this.isDone = (cube) => cube.isSolved(); // Some levels have another goal.
  }

  /** False in free play, when the cube was never scrambled. */
  get hasGoal() {
    return this.session.scramble.length > 0;
  }

  /** Turning the whole cube only changes how she holds it, so it is not counted. */
  get turns() {
    const { done, cube } = this.session;
    return done.filter((move) => !isWholeCubeTurn(move, cube.size)).length;
  }

  /** She has begun, and there is still something to solve. */
  get isUnderWay() {
    return this.hasGoal && !this.isSolved && (this.turns > 0 || this.clock.milliseconds > 0 || this.isStarted);
  }

  /** Write down a turn, an undo or a redo. After solving, turns are only for fun. */
  record({ kind, move, by, names }) {
    if (!this.hasGoal || this.isSolved) return;
    this.recording.addTurn({ kind, move, by, names, at: this.clock.milliseconds });
  }

  /**
   * Call this after each of her turns. It returns true at the moment she solves it.
   * `names` says how she looks at the cube, because words must face her.
   */
  checkSolved(names) {
    if (!this.isUnderWay || !this.isDone(this.session.cube, names)) return false;
    this.isSolved = true;
    this.solvedTurns = this.turns; // Turns she makes afterwards are only for fun.
    this.clock.pause();
    return true;
  }

  toSaveData() {
    return {
      session: this.session.toSaveData(),
      milliseconds: Math.round(this.clock.milliseconds),
      isSolved: this.isSolved,
      recording: this.recording.toSaveData(),
    };
  }

  static fromSaveData(data, now) {
    const session = CubeSession.fromSaveData(data.session);
    const puzzle = new Puzzle(session.cube.size, now);
    puzzle.session = session;
    const time = Number.isFinite(data.milliseconds) ? Math.max(0, data.milliseconds) : 0;
    puzzle.clock = new Stopwatch(time, now);
    puzzle.isSolved = data.isSolved === true;
    puzzle.recording = readRecording(data.recording, session);
    return puzzle;
  }
}

/** The recording must tell the same story as the cube. If not, we trust the cube. */
function readRecording(data, { cube: { size }, done, scramble }) {
  const text = (moves) => movesToText(moves, size);
  try {
    const recording = Recording.fromSaveData(data, size);
    if (scramble.length === 0 || text(recording.path.map(({ move }) => move)) === text(done)) return recording;
  } catch { /* An old or damaged recording. */ }
  return Recording.fromTurns(done, size);
}
