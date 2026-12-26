// Finds the move sequences she knows (twist, sunny, swap and so on) inside her
// turns, from whichever side she did them.

import { ALL_VIEWS, toEngineMove } from '../controls/view-names.js';
import { isSameLayer, quartersOf, withoutWholeTurns } from '../engine/move.js';
import { parseMoves } from '../engine/notation.js';
import { isReduced } from '../solver/method-4x4.js';
import { WHITE, pointsTo } from '../solver/method-tools.js';
import { methodFor } from '../solver/methods.js';
import { SEQUENCES } from '../solver/sequences.js';

// All sequences begin a little alike. After this many turns we can be sure
// which one she had in mind, so stopping there counts as a slip.
const SURE_AFTER = {
  sunny: 5, swap: 4, slideRight: 6, slideLeft: 6, sandwich: 5, carousel: 5, handshake: 4, flipFlop: 5, pancake: 6, teleport: 5,
};
const LONGEST = 40; // Enough steps to hold a sequence, half turns done in two, and some looking around.

// A lift may also come from the back or from below, or turn the top the other way.
const OTHER_FORMS = {
  lift: ["Rw U' Rw'", "Rw' U Rw", "Rw' U' Rw", 'Rw2 U Rw2', "Rw2 U' Rw2"],
  bigLift: ["Rw' U2 Rw", 'Rw2 U2 Rw2'],
};

const makeVersions = (size) => methodFor(size).sequences.flatMap((name) => (
  [SEQUENCES[name], ...(OTHER_FORMS[name] ?? [])].flatMap((text) => ALL_VIEWS.map((names) => (
    { name, names, moves: parseMoves(text, size).map((move) => toEngineMove(move, names)) })))));
const VERSIONS = { 2: makeVersions(2), 3: makeVersions(3), 4: makeVersions(4) };
// These build centres and pairs, so they come before white has to be at the bottom.
const BUILDING = ['lift', 'bigLift', 'handshake', 'flipFlop'];

/**
 * Returns { name, names, from, to, isWhole } for each one. `names` says how she
 * would have to hold the cube to see the sequence as the lesson shows it.
 */
export function findSequences({ states, steps, size }) {
  if (!VERSIONS[size]) return [];
  const found = [];
  let from = 0;
  while (from < steps.length) {
    const match = steps[from].isLayer ? matchAt({ states, steps, size }, from) : null;
    if (match) found.push(match);
    from = match ? match.to : from + 1;
  }
  return found;
}

/** The longest whole sequence that starts here, or else one that she nearly finished. */
function matchAt({ states, steps, size }, from) {
  const piece = steps.slice(from, from + LONGEST);
  const turns = withoutWholeTurns(piece.map(({ move }) => move), size);
  const places = piece.flatMap(({ isLayer }, i) => (isLayer ? [from + i + 1] : []));
  let [whole, slip] = [null, null];
  for (const { name, names, moves } of VERSIONS[size]) {
    const { matched, used } = follow(turns, moves);
    const result = { name, names, from, to: places[used - 1], isWhole: matched === moves.length };
    const isLonger = !whole || result.to > whole.to;
    if (result.isWhole && isLonger && isHeldRight(states[from], names, name)) whole = result;
    if (!result.isWhole && matched >= SURE_AFTER[name] && turns.length > used) slip = result;
  }
  return whole ?? slip;
}

/**
 * On the 3x3 the same turns can be the beginning of something else when they
 * are done on another side. The lessons always hold white at the bottom. On the
 * 4x4 that starts when every centre and every pair is done.
 */
function isHeldRight(cube, names, name) {
  if (cube.size === 2 || BUILDING.includes(name)) return true;
  if (cube.size === 4 && !isReduced(cube)) return false;
  const white = cube.pieces.find(({ stickers }) => stickers.length === 1 && stickers[0] === WHITE);
  return String(pointsTo(white, WHITE)) === String(DOWN[names.U]);
}
const DOWN = { U: [0, -1, 0], D: [0, 1, 0], R: [-1, 0, 0], L: [1, 0, 0], F: [0, 0, -1], B: [0, 0, 1] };

/** How far her turns follow the sequence. A half turn may be done as two quarter turns. */
function follow(turns, moves) {
  let used = 0;
  for (let matched = 0; matched < moves.length; matched += 1) {
    const [wanted, first, second] = [moves[matched], turns[used], turns[used + 1]];
    if (!first || !isSameLayer(first, wanted)) return { matched, used };
    if (quartersOf(first) === quartersOf(wanted)) used += 1;
    else if (wanted.turns === 2 && second && isSameLayer(first, second) && quartersOf(first) === quartersOf(second)) used += 2;
    else return { matched, used };
  }
  return { matched: moves.length, used };
}
