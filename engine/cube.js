// The cube itself. This is the single source of truth for the whole game:
// the 3D view only draws what this file says.
//
// One Cube class works for every size. Positions use doubled numbers, so a
// 3x3 uses -2, 0, 2 and a 4x4 uses -3, -1, 1, 3. That way the centre of the
// cube is always exactly 0, even when no piece sits there.

import { AXIS_NUMBER, FACES, FACE_NAMES, faceFromDirection } from './faces.js';
import { NO_ROTATION, applyOrientation, turnOrientation, turnVector } from './rotation.js';
import { layerNumbers } from './move.js';

export class Cube {
  /** A new cube always starts solved. */
  constructor(size) {
    if (!Number.isInteger(size) || size < 2) {
      throw new Error('A cube size must be a whole number, 2 or bigger.');
    }
    this.size = size;
    this.pieces = createPieces(size);
  }

  /** Turn some layers. This is the ONLY way a cube ever changes. */
  turn(move) {
    const axisNumber = AXIS_NUMBER[move.axis];
    const quarters = move.direction * move.turns;
    for (const piece of this.pieces) {
      if (!move.layers.includes(piece.position[axisNumber])) continue;
      piece.position = turnVector(piece.position, move.axis, quarters);
      piece.orientation = turnOrientation(piece.orientation, move.axis, quarters);
    }
    return this;
  }

  turnAll(moves) {
    for (const move of moves) this.turn(move);
    return this;
  }

  /**
   * Solved means each face shows one single colour. We look at colours, not at
   * pieces, so any way of holding the cube counts, and so do swapped 4x4
   * centres that look the same.
   */
  isSolved() {
    return FACE_NAMES.every((face) => {
      const colours = this.readFace(face).flat().map((sticker) => sticker.colour);
      return colours.every((colour) => colour === colours[0]);
    });
  }

  /**
   * Read a face as rows of stickers, just as you see it when you look at it.
   * A sticker's colour is the letter of the face it started on.
   */
  readFace(faceName) {
    const { normal, right, up } = FACES[faceName];
    const steps = layerNumbers(this.size);
    const pieceAt = new Map(this.pieces.map((piece) => [String(piece.position), piece]));

    return [...steps].reverse().map((upStep) => steps.map((rightStep) => {
      const place = normal.map((n, i) =>
        n * (this.size - 1) + right[i] * rightStep + up[i] * upStep);
      return findSticker(pieceAt.get(String(place)), faceName);
    }));
  }

  /** All the colours as one line of letters, face by face: U R F D L B. */
  toColourText() {
    return FACE_NAMES
      .map((face) => this.readFace(face).flat().map((sticker) => sticker.colour).join(''))
      .join('');
  }

  /** True only if every piece matches exactly, even pieces that look alike. */
  equals(other) {
    return this.size === other.size && this.pieces.every((piece, i) =>
      String(piece.position) === String(other.pieces[i].position)
      && String(piece.orientation) === String(other.pieces[i].orientation));
  }

  /**
   * The same cube, described the way she sees it when the engine faces named
   * R, U and F are on her right, on top and in front.
   */
  seenWith({ R, U, F }) {
    const rows = [R, U, F].map((face) => FACES[face].normal);
    const look = (vector) => applyOrientation(rows, vector).map((value) => value || 0);
    const seen = this.clone();
    for (const piece of seen.pieces) {
      piece.position = look(piece.position);
      const columns = [0, 1, 2].map((c) => look(piece.orientation.map((row) => row[c])));
      piece.orientation = [0, 1, 2].map((r) => columns.map((column) => column[r]));
    }
    return seen;
  }

  /** Plain numbers that can be sent to a Web Worker and turned back into a cube. */
  toPieceData() {
    return this.pieces.map(({ position, orientation }) => ({ position, orientation }));
  }

  static fromPieceData(size, data) {
    const cube = new Cube(size);
    cube.pieces.forEach((piece, i) => Object.assign(piece, data[i]));
    return cube;
  }

  clone() {
    const copy = Object.create(Cube.prototype); // Much quicker than building a new cube first.
    copy.size = this.size;
    copy.pieces = this.pieces.map((piece) => ({ ...piece }));
    return copy;
  }
}

// Only pieces on the outside exist. The hidden middle of a cube is empty.
function createPieces(size) {
  const steps = layerNumbers(size);
  const outside = size - 1;
  const pieces = [];
  for (const x of steps) for (const y of steps) for (const z of steps) {
    const home = [x, y, z];
    if (!home.some((value) => Math.abs(value) === outside)) continue;
    pieces.push({
      id: pieces.length,
      home,
      position: home,
      orientation: NO_ROTATION,
      stickers: FACE_NAMES.filter((face) => touchesFace(home, face, outside)),
    });
  }
  return pieces;
}

function touchesFace(position, faceName, outside) {
  const { axis, sign } = FACES[faceName];
  return position[AXIS_NUMBER[axis]] === sign * outside;
}

function findSticker(piece, faceName) {
  const colour = piece.stickers.find((home) =>
    faceFromDirection(applyOrientation(piece.orientation, FACES[home].normal)) === faceName);
  return { colour, pieceId: piece.id };
}
