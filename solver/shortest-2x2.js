// Finds a shortest solution for any 2x2.
//
// It is like digging a tunnel from both ends. One team starts at her cube and
// tries every turn. The other starts at the solved cube. Each round they go
// one turn deeper, and as soon as the teams meet, the path is as short as it
// can be. No 2x2 ever needs more than 11 turns.
//
// Turning the left side looks the same as turning the right side the other
// way, so we keep the back bottom left corner still and use only U, R and F.

import { Cube } from '../engine/cube.js';
import { applyOrientation } from '../engine/rotation.js';
import { parseMove } from '../engine/notation.js';

const STILL = '-1,-1,-1';
const TURNS = ['U', 'U2', "U'", 'R', 'R2', "R'", 'F', 'F2', "F'"];
const BACK = [2, 1, 0, 5, 4, 3, 8, 7, 6]; // The turn that undoes each one.

const PLACES = new Cube(2).pieces.map(({ home }) => String(home)).filter((place) => place !== STILL);

// For each turn: where each place goes, and how much a corner twists on the way.
const EFFECTS = TURNS.map((name) => {
  const cube = new Cube(2).turn(parseMove(name, 2));
  const moved = cube.pieces.filter(({ home }) => String(home) !== STILL);
  return moved.map((piece) => ({ to: PLACES.indexOf(String(piece.position)), twist: twistOf(piece.orientation, piece.position) }));
});

/** Returns the moves as text, such as "R U2 F'". A solved cube gives "". */
export function findShortest(cube) {
  const start = readCorners(cube);
  const solved = readCorners(new Cube(2));
  if (keyOf(start) === keyOf(solved)) return '';
  const ours = createTeam(start);
  const theirs = createTeam(solved);
  for (;;) {
    const digger = ours.edge.length <= theirs.edge.length ? ours : theirs;
    const other = digger === ours ? theirs : ours;
    const meeting = digOneDeeper(digger, other);
    if (meeting !== null) return joinPaths(ours, theirs, meeting);
  }
}

function createTeam(corners) {
  // `seen` remembers how we first reached each cube, so we can walk back.
  return { edge: [corners], seen: new Map([[keyOf(corners), null]]) };
}

function digOneDeeper(team, other) {
  const next = [];
  let meeting = null;
  for (const corners of team.edge) {
    const from = keyOf(corners);
    for (let turn = 0; turn < TURNS.length; turn += 1) {
      const after = turnCorners(corners, turn);
      const key = keyOf(after);
      if (team.seen.has(key)) continue;
      team.seen.set(key, { from, turn });
      if (other.seen.has(key)) meeting ??= key;
      next.push(after);
    }
    if (meeting !== null) break;
  }
  team.edge = next;
  return meeting;
}

function joinPaths(ours, theirs, meeting) {
  const first = [];
  for (let step = ours.seen.get(meeting); step; step = ours.seen.get(step.from)) first.unshift(step.turn);
  const second = [];
  for (let step = theirs.seen.get(meeting); step; step = theirs.seen.get(step.from)) second.push(BACK[step.turn]);
  return [...first, ...second].map((turn) => TURNS[turn]).join(' ');
}

// We write each cube as 7 numbers, one for each place: which corner is there
// and how it is twisted.
function readCorners(cube) {
  const still = cube.pieces.find((piece) => String(piece.position) === STILL);
  const corners = new Array(PLACES.length);
  for (const piece of cube.pieces) {
    if (piece === still) continue;
    // Where would this corner be if the cube were solved around the still one?
    const goal = applyOrientation(still.orientation, piece.home).map((value) => value || 0);
    const turned = compare(piece.orientation, still.orientation);
    corners[PLACES.indexOf(String(piece.position))] = PLACES.indexOf(String(goal)) * 3 + twistOf(turned, piece.position);
  }
  return corners;
}

function turnCorners(corners, turn) {
  const after = new Array(corners.length);
  EFFECTS[turn].forEach(({ to, twist }, from) => {
    const corner = corners[from];
    const oldTwist = corner % 3;
    after[to] = corner - oldTwist + (oldTwist + twist) % 3;
  });
  return after;
}

// The last corner is whichever one is left, so six numbers are enough.
function keyOf(corners) {
  let key = 0;
  for (let i = 0; i < 6; i += 1) key = key * 21 + corners[i];
  return key;
}

/** 0, 1 or 2: how far the corner's up-down sticker has moved round the corner, clockwise. */
function twistOf(orientation, [x, y, z]) {
  const axis = applyOrientation(orientation, [0, 1, 0]).findIndex((value) => value !== 0);
  if (axis === 1) return 0;
  // Going clockwise round a corner visits the axes in opposite orders on
  // neighbouring corners.
  const isEven = x * y * z > 0;
  return (axis === 0) === isEven ? 1 : 2;
}

/** The turn that takes the second orientation to the first. */
function compare(a, b) {
  return [0, 1, 2].map((r) => [0, 1, 2].map((c) => a[r].reduce((sum, value, i) => sum + value * b[c][i], 0)));
}

/** How many cubes can be reached in each number of turns. Used by the tests. */
export function countByDepth(depth) {
  const team = createTeam(readCorners(new Cube(2)));
  const nobody = { seen: new Map() };
  const counts = [1];
  for (let i = 0; i < depth; i += 1) {
    digOneDeeper(team, nobody);
    counts.push(team.edge.length);
  }
  return counts;
}
