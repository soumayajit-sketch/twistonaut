// The Word Cube: which text is on which box.
//
// `boxes` is a list of texts for a neat cube, side by side in the order
// U R F D L B, and each side row by row: 54 for a 3x3 and 96 for a 4x4. An
// empty text is a plain box. The texts never change. When the cube turns, they
// travel with their pieces, so the engine's cube always knows where every word is.

import { Cube } from '../engine/cube.js';
import { FACES, FACE_NAMES } from '../engine/faces.js';
import { applyOrientation } from '../engine/rotation.js';

export const WORD_SIZES = [3, 4];
export const countBoxes = (size) => 6 * size * size;

const PLACES = Object.fromEntries(WORD_SIZES.map((size) => [size, new Map(FACE_NAMES.flatMap((face) => (
  new Cube(size).readFace(face).flatMap((cells, row) => cells.map(({ pieceId }, column) => [pieceId + face, placeOn(face, row, column, size)])))))]));

/** The place of one box in `boxes`. `home` is the side where its sticker started. */
export const placeOf = (pieceId, home, size) => PLACES[size].get(pieceId + home);

/** The place in `boxes` for a row and column of a side of the neat cube. */
export function placeOn(side, row, column, size) {
  return (FACE_NAMES.indexOf(side) * size + row) * size + column;
}

export const createBoxes = (size) => Array(countBoxes(size)).fill('');

/**
 * Reads a side, row by row and from left to right, just as you see it when
 * you look at it: [{ text, pieceId, isUpright }]. The cube must be described the
 * way she sees it: see `seenWith` in engine/cube.js.
 */
export function readSide(seenCube, boxes, side) {
  return seenCube.readFace(side).map((row) => row.map(({ colour, pieceId }) => ({
    text: boxes[placeOf(pieceId, colour, seenCube.size)],
    pieceId,
    isUpright: isUpright(seenCube.pieces[pieceId], colour, side),
  })));
}

/** On a real sticker the text turns with its piece. Does it still stand up straight? */
function isUpright({ orientation }, home, side) {
  return String(applyOrientation(orientation, FACES[home].up)) === String(FACES[side].up);
}
