// Solves a 4x4 the way she learns it:
//
//   whiteCentre   the first centre                        see centres-4x4.js
//   yellowCentre  the one on the other side
//   centres       the four sides, with the right neighbours
//   twins         most edges find their twin               see edges-4x4.js
//   lastTwins     and the last two edges as well
//   ...           now it turns like a 3x3, and the stages of method-3x3.js follow
//
// On the way two things can happen that a 3x3 never shows. One edge may look
// flipped, or two edges may have to change places. The "pancake" and the
// "teleport" put that right.
//
// To reuse the 3x3 way we describe the 4x4 as a 3x3: four centre pieces count
// as one centre, and two twins as one edge.

import { Cube } from '../engine/cube.js';
import { tidyMoves, withoutWholeTurns } from '../engine/move.js';
import { movesToText, parseMoves } from '../engine/notation.js';
import { countWholeCentres, hasCentres, hasWhiteCentre, hasYellowCentre, nextCentreStep } from './centres-4x4.js';
import { countPairs, hasMostPairs, hasPairs, nextEdgeStep } from './edges-4x4.js';
import * as way3 from './method-3x3.js';
import { TOP_TURNS, WHITE, WHOLE_TURNS, YELLOW, addStep, after, pointsTo, same, turnThatBrings, workStepByStep } from './method-tools.js';
import { SEQUENCES } from './sequences.js';
import { findShortWay as way3Short, readPieces } from './two-phase-3x3.js';

export { hasCentres, hasWhiteCentre, hasYellowCentre };

const FRONT = [0, 0, 1];
const UP = [0, 1, 0];
const DOWN = [0, -1, 0];
const PIECES = new Cube(4).pieces;
const SMALL = new Cube(3).pieces;
const WHITE_CENTRE = SMALL.find(({ stickers }) => String(stickers) === WHITE).id;

// Which 4x4 pieces play the part of each 3x3 piece?
const PARTS = SMALL.map(({ stickers }) => PIECES.filter((piece) => String(piece.stickers) === String(stickers)).map(({ id }) => id));
const partsOf = (smallId) => PARTS[smallId];

/** Ready to be turned like a 3x3. */
export const isReduced = (cube) => hasCentres(cube) && hasPairs(cube);

/** The 4x4 described as a 3x3. Only ask this when isReduced says yes. */
export function asSmallCube(cube) {
  return Cube.fromPieceData(3, PARTS.map(([id]) => {
    const { position, orientation } = cube.pieces[id];
    // 3 is outside on both cubes. 1 is the inside, which the 3x3 calls 0.
    return { position: position.map((value) => (Math.abs(value) === 3 ? Math.sign(value) * 2 : 0)), orientation };
  }));
}

const likeSmall = (isDone) => (cube) => isReduced(cube) && isDone(asSmallCube(cube));

const isSolved = (cube) => cube.isSolved();

export const STAGES = [
  { name: 'whiteCentre', isDone: hasWhiteCentre },
  { name: 'yellowCentre', isDone: hasYellowCentre },
  { name: 'centres', isDone: hasCentres },
  { name: 'twins', isDone: (cube) => hasCentres(cube) && hasMostPairs(cube) },
  { name: 'lastTwins', isDone: isReduced },
  ...way3.STAGES.slice(0, -1).map(({ name, isDone }) => ({ name, isDone: likeSmall(isDone) })),
  { name: 'lastEdges', isDone: isSolved },
];

const isDoneWith = (name) => STAGES.find((stage) => stage.name === name).isDone;
export const hasTwins = isDoneWith('twins');
export const hasCross = isDoneWith('cross');
export const hasFirstLayer = isDoneWith('corners');
export const hasTwoLayers = isDoneWith('middle');
export const hasYellowCross = isDoneWith('yellowCross');
export const hasLastCorners = isDoneWith('lastCorners');

/** Is this edge or corner where it belongs? Only for a cube that isReduced. */
export function isPieceHome(cube, piece) {
  const small = asSmallCube(cube);
  return way3.isPieceHome(small, small.pieces[PARTS.findIndex((ids) => ids.includes(piece.id))]);
}

export const ALL_JOINED = 48; // 24 centre pieces and 24 twins.

/** How many pieces are joined up, and then how many edges and corners are home as well? */
export function countFitting(cube) {
  if (isReduced(cube)) return ALL_JOINED + way3.countHome(asSmallCube(cube));
  return Math.min(ALL_JOINED - 1, countWholeCentres(cube) * 4 + countPairs(cube) * 2);
}

/** Is this order an odd one? Every swap of two pieces changes the answer. */
const isOddOrder = (list) => list.reduce((count, a, i) => count + list.slice(i + 1).filter((b) => b < a).length, 0) % 2 === 1;

/** Do the last edges show something that a 3x3 never does? 'flipped', 'swapped' or null. */
export function findOddCase(cube) {
  const { corners, edges, flip } = readPieces(asSmallCube(cube));
  if (flip.filter(Boolean).length % 2 === 1) return 'flipped';
  return isOddOrder(corners) === isOddOrder(edges) ? null : 'swapped';
}

/** Solve until `isDone` says so. With a `limit` it stops after about that many turns. */
export function solveByMethod(cube, isDone = isSolved, limit = Infinity) {
  return workStepByStep(cube, { isDone, limit, addNextStep });
}

function addNextStep(work) {
  const { cube } = work;
  if (!hasCentres(cube)) addCentreStep(work);
  else if (!hasPairs(cube)) addEdgeStep(work);
  else addSmallStep(work, asSmallCube(cube));
}

const get = (cube, ids) => ids.map((id) => cube.pieces[id]);

function addCentreStep(work) {
  const { cube } = work;
  const { kind, text, colour, focus } = nextCentreStep(cube);
  addStep(work, kind, STAGES.find(({ isDone }) => !isDone(cube)).name, text, get(cube, focus));
  work.steps.at(-1).colour = colour;
}

function addEdgeStep(work) {
  const { cube } = work;
  const { kind, text, focus } = nextEdgeStep(cube);
  addStep(work, kind, hasMostPairs(cube) ? 'lastTwins' : 'twins', text ?? SEQUENCES[kind], get(cube, focus));
}

/** One step of the 3x3 way, or one of the two cases that only a 4x4 has. */
function addSmallStep(work, small) {
  const isStanding = same(pointsTo(small.pieces[WHITE_CENTRE], WHITE), DOWN); // If not, the 3x3 way says so first.
  if (isStanding && way3.hasTwoLayers(small) && !way3.hasYellowCross(small) && addPancakeStep(work, small)) return;
  if (isStanding && way3.hasLastCorners(small) && addTeleportStep(work, small)) return;
  const { kind, stage, moves, focus } = way3.nextStep(small);
  addStep(work, kind, stage, movesToText(moves, 3), get(work.cube, focus.flatMap(partsOf)));
}

const lastEdgesOf = (small) => small.pieces.filter(({ stickers }) => stickers.length === 2 && stickers.includes(YELLOW));
const isUp = (piece) => same(pointsTo(piece, YELLOW), UP);
const addFor = (work, kind, stage, text, pieces) => addStep(work, kind, stage, text, get(work.cube, pieces.flatMap(({ id }) => partsOf(id))));

/** On a 3x3, 0, 2 or 4 of the last edges are {yellow} on top. With 1 or 3, one of them is flipped. */
const isFlipped = (small) => lastEdgesOf(small).filter(isUp).length % 2 === 1;

function addPancakeStep(work, small) {
  if (!isFlipped(small)) return false;
  const edges = lastEdgesOf(small);
  const ready = edges.filter(isUp);
  const isAcross = (a, b) => a.position[0] === -b.position[0] && a.position[2] === -b.position[2];
  // With only one ready, flipping the edge across from it makes a line.
  const flat = edges.find((edge) => !isUp(edge) && (ready.length === 3 || isAcross(edge, ready[0])));
  const turn = turnThatBrings(TOP_TURNS, flat.position, FRONT);
  if (turn) addFor(work, 'pancakeStart', 'yellowCross', turn, [flat]);
  else addFor(work, 'pancake', 'yellowCross', SEQUENCES.pancake, [flat]);
  return true;
}

/** On a 3x3 it can never happen that exactly two edges have to change places. */
function addTeleportStep(work, small) {
  const away = lastEdgesOf(small).filter((edge) => !way3.isPieceHome(small, edge));
  if (away.length !== 2) return false;
  const [a, b] = away;
  const isAcross = a.position[0] === -b.position[0] && a.position[2] === -b.position[2];
  // Two neighbours cannot use it at once. The front one goes, and a carousel does the rest.
  const turns = WHOLE_TURNS.filter((text) => after(small, text).pieces[a.id].position[2] !== 0);
  const turn = isAcross ? turns[0] : '';
  if (turn) addFor(work, 'teleportStart', 'lastEdges', turn, away);
  else addFor(work, isAcross ? 'teleport' : 'teleportAnywhere', 'lastEdges', SEQUENCES.teleport, away);
  return true;
}

// ---- A shorter way ----

/**
 * About half as long as the way she learns, as text. The centres and the edges
 * are built the same way, and then the 3x3 search finds a short ending.
 */
export function findShortWay(cube) {
  const work = cube.clone();
  const moves = [];
  const play = (more) => { moves.push(...more); work.turnAll(more); };
  play(solveByMethod(work, isReduced).flatMap((step) => step.moves));
  // A real 3x3 can never look like this, so the search needs it put right first.
  if (findOddCase(work) === 'flipped') play(parseMoves(SEQUENCES.pancake, 4));
  if (findOddCase(work) === 'swapped') play(parseMoves(SEQUENCES.teleport, 4));
  play(parseMoves(way3Short(asSmallCube(work)), 4));
  return movesToText(tidyMoves(withoutWholeTurns(moves, 4)), 4);
}
