// Follows her along a list of moves, and notices when she steps off the path
// and when she comes back. It knows nothing about the screen.

import { carryMove, isSameLayer, joinMoves, quartersOf } from '../engine/move.js';

export class PathFollower {
  constructor(moves) {
    this.moves = moves;
    this.index = 0;
    // What is left of the next move while she does it in parts: a half turn as two
    // quarter turns, or a wide turn one layer at a time.
    this.parts = [];
    this.astray = []; // Turns made after leaving the path.
  }

  get isFinished() {
    return this.index === this.moves.length;
  }

  /** What should be turned next, or null at the end. */
  get next() {
    if (this.isFinished) return null;
    return this.parts.at(-1) ?? this.moves[this.index];
  }

  /**
   * Tell it about a turn. It answers 'next' (on the path), 'part' (one part of
   * the move), 'done' (path finished) or 'astray' (off the path).
   */
  turn(move) {
    if (this.astray.length > 0) return this.wander(move);
    const wanted = this.next;
    if (wanted && isSameLayer(wanted, move)) {
      if (quartersOf(wanted) === quartersOf(move)) {
        this.parts = [];
        this.index += 1;
        return this.isFinished ? 'done' : 'next';
      }
      // Two quarter turns make a half turn, whichever way she goes.
      if (wanted.turns === 2) return this.didPart(move);
    } else if (wanted && isLayerOf(wanted, move)) {
      return this.didPart({ ...wanted, layers: wanted.layers.filter((layer) => !move.layers.includes(layer)) });
    }
    return this.wander(move);
  }

  didPart(rest) {
    this.parts.push(rest);
    return 'part';
  }

  /** The whole cube was turned, so everything still to do moves with it. */
  carry(whole) {
    const carry = (move) => carryMove(move, whole);
    this.moves = this.moves.map(carry);
    this.astray = this.astray.map(carry);
    this.parts = this.parts.map(carry);
  }

  /** Off the path, turns that cancel out bring her back, with or without Undo. */
  wander(move) {
    const last = this.astray.at(-1);
    if (last && isSameLayer(last, move)) {
      this.astray.pop();
      const joined = joinMoves(last, move);
      if (joined) this.astray.push(joined);
    } else {
      this.astray.push(move);
    }
    return this.astray.length > 0 ? 'astray' : 'next';
  }

  /** She used Undo, and this is the turn that was played backwards. */
  undo(backwards) {
    if (this.astray.length > 0) return this.wander(backwards);
    if (this.parts.length > 0) {
      this.parts.pop();
      return 'next';
    }
    if (this.index === 0) return this.wander(backwards);
    this.index -= 1;
    return 'next';
  }
}

/** Is this one of the two layers of a wide turn, turned just as far? */
const isLayerOf = (wide, move) => wide.layers.length === 2 && move.layers.length === 1 && wide.axis === move.axis
  && wide.layers.includes(move.layers[0]) && quartersOf(wide) === quartersOf(move);
