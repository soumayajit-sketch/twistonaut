// The quick arithmetic behind the word hints.
//
// A piece can be held in 24 ways, and together with its kind that says exactly
// where it is and how it is twisted. We call that a "spot", a number from 0 to
// 23. All corners can then share one small table of what each turn does, and so
// can all edges and all centres. The tables are made with the engine's own
// rotations, once for each cube size.
//
// On a 3x3 only the outside layers turn, so the six centres stay where they
// are. On a 4x4 the inner layers turn as well.

import { parseMove } from '../engine/notation.js';
import { NO_ROTATION, applyOrientation, turnOrientation } from '../engine/rotation.js';
import { AXIS_NUMBER, FACE_NAMES } from '../engine/faces.js';

// A centre, an edge and a corner of each cube.
const EXAMPLES = {
  3: { 1: [0, 0, 2], 2: [2, 2, 0], 3: [2, 2, 2] },
  4: { 1: [1, 1, 3], 2: [3, 3, 1], 3: [3, 3, 3] },
};
const LAYERS = { 3: [''], 4: ['', '2'] };
const SPOTS = 24;
const MOST_FOR_TABLES = 4; // Up to four pieces, there are so few cases that we can number them all.

const ROTATIONS = [NO_ROTATION];
const NUMBER = new Map([[String(NO_ROTATION), 0]]);
for (const rotation of ROTATIONS) { // The list grows while we walk along it.
  for (const axis of ['x', 'y', 'z']) {
    const next = turnOrientation(rotation, axis, 1);
    if (NUMBER.has(String(next))) continue;
    NUMBER.set(String(next), ROTATIONS.length);
    ROTATIONS.push(next);
  }
}

const times = (a, b) => a.map((row) => [0, 1, 2].map((c) => row.reduce((sum, value, i) => sum + value * b[i][c], 0)));
const pack = (spots) => spots.reduce((sum, spot) => sum * SPOTS + spot, 0);

export const kindOf = (piece) => piece.stickers.length;

/** Every orientation that would put this piece at `position`. */
export function orientationsAt(piece, position) {
  return ROTATIONS.filter((rotation) => String(applyOrientation(rotation, piece.home)) === String(position));
}

const made = {};

/** The tables and searches for one cube size. */
export const spotsFor = (size) => (made[size] ??= makeSpots(size));

function makeSpots(size) {
  const examples = EXAMPLES[size];
  const turns = LAYERS[size].flatMap((layer) => FACE_NAMES.flatMap((face) => ['', "'", '2'].map((ending) => parseMove(layer + face + ending, size))));
  const inverse = turns.map((_, i) => [i - (i % 3) + 1, i - (i % 3), i][i % 3]);

  // after[kind][turn][spot] is the new spot.
  const after = Object.fromEntries(Object.entries(examples).map(([kind, example]) => [kind, turns.map((turn) => Uint8Array.from(ROTATIONS, (rotation, spot) => {
    const isMoving = turn.layers.includes(applyOrientation(rotation, example)[AXIS_NUMBER[turn.axis]]);
    return isMoving ? NUMBER.get(String(turnOrientation(rotation, turn.axis, turn.direction * turn.turns))) : spot;
  }))]));

  const homes = new Map(); // The rotation that takes the example piece to each home.
  function homeRotation(piece) {
    const key = String(piece.home);
    if (!homes.has(key)) homes.set(key, ROTATIONS.find((rotation) => String(applyOrientation(rotation, examples[kindOf(piece)])) === key));
    return homes.get(key);
  }

  /** The spot of a piece now, or with another orientation. */
  function spotOf(piece, orientation = piece.orientation) {
    return NUMBER.get(String(times(orientation, homeRotation(piece)).map((row) => row.map((value) => value || 0))));
  }

  /**
   * The fewest turns that bring all these pieces from `start` to `goal` at the
   * same time. We search from both ends and stop where the two searches meet.
   * Returns the turns, or null if it takes more than `limit`.
   */
  function findTurns(kinds, start, goal, limit = 20) {
    if (pack(start) === pack(goal)) return [];
    const Known = kinds.length <= MOST_FOR_TABLES ? KnownInTable : KnownInMap;
    const ends = [start, goal].map((spots) => {
      const known = new Known(kinds.length);
      known.add(pack(spots), 0, -1);
      return { known, edge: [spots] };
    });
    for (let length = 1; length <= limit; length += 1) {
      const side = ends[0].edge.length <= ends[1].edge.length ? 0 : 1;
      const [mine, other] = [ends[side], ends[1 - side]];
      const next = [];
      for (const spots of mine.edge) {
        const from = pack(spots);
        for (let turn = 0; turn < turns.length; turn += 1) {
          let key = 0;
          for (let i = 0; i < kinds.length; i += 1) key = key * SPOTS + after[kinds[i]][turn][spots[i]];
          if (mine.known.has(key)) continue;
          mine.known.add(key, from, turn);
          if (other.known.has(key)) return joinHalves(ends, key).map((number) => turns[number]);
          next.push(turnAll(kinds, spots, turn));
        }
      }
      mine.edge = next;
    }
    return null;
  }

  const turnAll = (kinds, spots, turn) => spots.map((spot, i) => after[kinds[i]][turn][spot]);

  function joinHalves([fromStart, fromGoal], meeting) {
    const walkBack = (known) => {
      const found = [];
      for (let key = meeting; known.turnTo(key) >= 0; key = known.cameFrom(key)) found.push(known.turnTo(key));
      return found;
    };
    return [...walkBack(fromStart.known).reverse(), ...walkBack(fromGoal.known).map((turn) => inverse[turn])];
  }

  const distances = new Map();
  /** The fewest turns for one piece alone. */
  function distanceOf(kind, start, goal) {
    const key = (kind * SPOTS + start) * SPOTS + goal;
    if (!distances.has(key)) distances.set(key, findTurns([kind], [start], [goal]).length);
    return distances.get(key);
  }

  /** The spots after some turns. */
  const spotsAfter = (kinds, spots, done) => done.reduce((now, turn) => turnAll(kinds, now, turns.indexOf(turn)), spots);

  return { spotOf, findTurns, distanceOf, spotsAfter };
}

// What a search knows: how it came to every case. A table is much quicker than a
// map, but it only fits when there are few pieces.

class KnownInTable {
  constructor(count) {
    this.from = new Int32Array(SPOTS ** count);
    this.turn = new Int8Array(SPOTS ** count); // 0: never seen. Otherwise the turn plus 2.
  }

  has(key) { return this.turn[key] !== 0; }

  add(key, from, turn) { this.from[key] = from; this.turn[key] = turn + 2; }

  cameFrom(key) { return this.from[key]; }

  turnTo(key) { return this.turn[key] - 2; }
}

class KnownInMap {
  constructor() { this.steps = new Map(); }

  has(key) { return this.steps.has(key); }

  add(key, from, turn) { this.steps.set(key, { from, turn }); }

  cameFrom(key) { return this.steps.get(key).from; }

  turnTo(key) { return this.steps.get(key).turn; }
}
