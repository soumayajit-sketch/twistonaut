// Turns the short words in a lesson into pieces and moves.

import { readSide } from '../words/boxes.js';
import { parseMoves } from '../engine/notation.js';
import { fittingWhiteCorners } from '../solver/method-2x2.js';
import { nextCentreStep } from '../solver/centres-4x4.js';
import { findLooseEdges, nextEdgeStep } from '../solver/edges-4x4.js';
import { isPieceHome } from '../solver/method-3x3.js';
import { isPieceHome as isHomeOn4 } from '../solver/method-4x4.js';
import { WHITE, YELLOW, pointsTo } from '../solver/method-tools.js';
import { SEQUENCES } from '../solver/sequences.js';

// Pieces are described by their number of stickers: 1 centre, 2 edge, 3 corner.
const stickers = (count) => ({ stickers: list }) => list.length === count;
const has = (colour) => (piece) => piece.stickers.includes(colour);
const isUp = (colour) => (piece) => has(colour)(piece) && pointsTo(piece, colour)[1] === 1;
const choose = (...tests) => (cube) => cube.pieces.filter((piece) => tests.every((test) => test(piece, cube)));
const not = (test) => (...all) => !test(...all);
const isOnTop = ({ position }) => position[1] > 0;
const isHome = (piece, cube) => (cube.size === 4 ? isHomeOn4 : isPieceHome)(cube, piece);
const piecesOf = (step) => (cube) => step(cube).focus.map((id) => cube.pieces[id]);

/** The names a lesson can use after `glow`. The cube is described as she sees it. */
const GLOWS = {
  corner: choose(stickers(3), ({ position }) => position.every((value) => value > 0)),
  corners: choose(stickers(3)),
  edges: choose(stickers(2)),
  centres: choose(stickers(1)),
  pair: biggestMatch,
  white: fittingWhiteCorners,
  missing: (cube) => (cube.size === 2
    ? choose(has(WHITE))(cube).filter((piece) => !fittingWhiteCorners(cube).includes(piece))
    : choose(stickers(3), has(WHITE), not(isHome))(cube)),
  petals: choose(stickers(2), isUp(WHITE)),
  loosePetal: choose(stickers(2), has(WHITE), not(isUp(WHITE))),
  cross: choose(stickers(2), has(WHITE), isHome),
  slider: choose(stickers(2), isOnTop, not(has(YELLOW))),
  yellowEdges: choose(stickers(2), isUp(YELLOW)),
  yellow: choose(stickers(3), has(YELLOW)),
  headlights: (cube) => {
    const ends = ['B', 'L', 'R', 'F'].map((face) => cube.readFace(face)[0]).map((row) => [row[0], row.at(-1)]);
    const pair = ends.find(([left, right]) => left.colour === right.colour) ?? [];
    return pair.map(({ pieceId }) => cube.pieces[pieceId]);
  },
  homeEdge: choose(stickers(2), has(YELLOW), isHome),
  // ---- Only on the 4x4 ----
  whiteCentre: choose(stickers(1), has(WHITE)),
  passenger: piecesOf(nextCentreStep), // The centre piece that takes the lift next.
  nextTwins: piecesOf(nextEdgeStep),
  looseEdges: findLooseEdges,
  frontEdge: choose(stickers(2), isOnTop, ({ position: [, y, z] }) => y === z),
  topRight: choose(stickers(2), ({ position: [x, y] }) => x === 3 && y === 3),
  flipped: choose(stickers(2), has(YELLOW), not(isUp(YELLOW))),
  awayEdges: choose(stickers(2), not(isHome)),
};

/** `what` is one of the names above. On the Word Cube it is a list of texts, and `lessonWords` makes the words. */
export function piecesToGlow(what, cube, lessonWords = null) {
  if (Array.isArray(what)) return boxesWith(what, cube, lessonWords().boxes);
  if (!GLOWS[what]) throw new Error(`Lessons cannot make "${what}" glow.`);
  return GLOWS[what](cube).map(({ id }) => id);
}

/** The boxes with these texts. If a text is there twice, the one closest to the front. */
function boxesWith(texts, cube, boxes) {
  const cells = ['F', 'R', 'U', 'L', 'B', 'D'].flatMap((side) => readSide(cube, boxes, side).flat());
  return texts.map((text) => {
    const cell = cells.find((each) => each.text === text);
    if (!cell) throw new Error(`No box in this lesson says "${text}".`);
    return cell.pieceId;
  });
}

/** Corners fit together when they have been turned the same way. */
function biggestMatch(cube) {
  const groups = cube.pieces.map((piece) =>
    cube.pieces.filter((other) => String(other.orientation) === String(piece.orientation)));
  return groups.reduce((best, group) => (group.length > best.length ? group : best));
}

/** A sequence name such as 'twist', or moves such as "R U". */
export function lessonMoves(text, size) {
  return parseMoves(SEQUENCES[text] ?? text, size);
}

/** The moves that make the cube each lesson step starts with, so she can also go back. */
export function findStartingMoves(lesson, size) {
  let moves = [];
  return lesson.map((step) => {
    if (step.start !== undefined) moves = parseMoves(step.start, size);
    const start = moves;
    if (step.do) moves = [...moves, ...lessonMoves(step.do, size)];
    return start;
  });
}
