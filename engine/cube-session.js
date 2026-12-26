// One go at a puzzle: the cube, how it was scrambled, and every turn made.
// It looks after undo, redo, saving and loading.

import { Cube } from './cube.js';
import { invertMove } from './move.js';
import { movesToText, parseMoves } from './notation.js';

const SAVE_VERSION = 1;

export class CubeSession {
  constructor(size, scramble = []) {
    this.cube = new Cube(size).turnAll(scramble);
    this.scramble = [...scramble];
    this.done = [];
    this.undone = [];
  }

  /** Mix the cube one turn at a time, so she can watch it happen. */
  addScrambleTurn(move) {
    if (this.done.length > 0) throw new Error('A puzzle can only be scrambled before the first turn.');
    this.cube.turn(move);
    this.scramble.push(move);
  }

  turn(move) {
    this.cube.turn(move);
    this.done.push(move);
    this.undone = []; // A new turn starts a new path, so there is nothing to redo.
  }

  /** Take back the last turn. Returns the move to animate, or null if there is none. */
  undo() {
    const move = this.done.pop();
    if (!move) return null;
    const backwards = invertMove(move);
    this.cube.turn(backwards);
    this.undone.push(move);
    return backwards;
  }

  /** Put back a turn that was undone. Returns the move to animate, or null. */
  redo() {
    const move = this.undone.pop();
    if (!move) return null;
    this.cube.turn(move);
    this.done.push(move);
    return move;
  }

  /**
   * We save the moves, not the stickers. Playing real moves again can only
   * ever make a real cube, so an impossible cube can never be loaded.
   * `colours` is kept as a check that nothing was damaged.
   */
  toSaveData() {
    const { size } = this.cube;
    return {
      version: SAVE_VERSION,
      size,
      scramble: movesToText(this.scramble, size),
      done: movesToText(this.done, size),
      undone: movesToText(this.undone, size),
      colours: this.cube.toColourText(),
    };
  }

  static fromSaveData(data) {
    if (data?.version !== SAVE_VERSION) throw new Error('This saved cube is from a version I cannot read.');
    const { size } = data;
    const session = new CubeSession(size, parseMoves(data.scramble, size));
    session.done = parseMoves(data.done, size);
    session.undone = parseMoves(data.undone, size);
    session.cube.turnAll(session.done);
    if (session.cube.toColourText() !== data.colours) throw new Error('This saved cube looks damaged.');
    return session;
  }
}
