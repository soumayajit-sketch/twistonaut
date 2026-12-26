// Zib's way to build a line of words: bring the boxes one at a time, and keep
// the ones that are already right. The middle box of a side never leaves it on a
// 3x3, so there we may first hold the cube so that this box faces her. On a 4x4
// every box can travel. It never looks at how the cube was scrambled.
//
// A line can go in several rows, and some boxes look the same, so there are
// many ways. We make a good guess at the shortest few and choose the best one.

import { namesFrom, toEngineMove } from '../controls/view-names.js';
import { FACES } from '../engine/faces.js';
import { parseMoves } from '../engine/notation.js';
import { applyOrientation } from '../engine/rotation.js';
import { placeOf, readSide } from './boxes.js';
import { kindOf, orientationsAt, spotsFor } from './spots.js';
import { describeHold, describeStep } from './word-hints.js';

const WAYS_TO_TRY = 8;
const OPTIONS_PER_PLACE = 6; // Boxes that look the same: the nearest ones are enough.
const TOGETHER = 3; // A way this short needs no parts.
const FRONT = namesFrom('U', 'F');
const RING = ['F', 'R', 'B', 'L'];

// All the ways to hold the cube, the ones with the fewest whole-cube turns first.
const SINGLE = ['x', "x'", 'x2', 'y', "y'", 'y2', 'z', "z'", 'z2'];
const HOLDS = ['', ...SINGLE, ...SINGLE.flatMap((a) => SINGLE.map((b) => `${a} ${b}`))].map((text) => parseMoves(text, 3));

/** Steps for all the lines that are still missing, with engine moves. */
export function findWordPlan(task, cube, names) {
  const seen = cube.seenWith(names);
  const work = task.copy();
  work.look(seen, FRONT);
  const steps = [];
  while (!work.isDone) {
    const numbers = work.isStory ? work.lines.map((_, i) => i) : [work.found.indexOf(false)];
    const part = planLines(work, seen, numbers);
    steps.push(...part);
    for (const { moves } of part) seen.turnAll(moves);
    if (work.look(seen, FRONT).length === 0) throw new Error('This plan does not build the words.');
  }
  return steps.map((step) => ({ ...step, skip: 0, moves: step.moves.map((move) => toEngineMove(move, names)) }));
}

/** The best way to get these lines onto the cube at the same time. */
function planLines(task, cube, numbers) {
  const ways = findAllWays(task, cube, numbers);
  if (ways.length === 0) throw new Error('These words cannot be built on this cube.');
  const best = ways.sort((a, b) => a.guess - b.guess).slice(0, WAYS_TO_TRY).map(solveWay);
  const { placement, parts } = best.reduce((a, b) => (b.length < a.length ? b : a));
  return describe(task, cube, numbers, placement, parts);
}

// ---- Where could the lines go? ----

/**
 * A placement is { hold, cube, wishes }: how to hold the cube, and what should be where.
 * A wish is { position, texts: [{ side, row, column, line, text }] }.
 */
function findAllWays(task, cube, numbers) {
  if (task.isStory) return waysWithShortestHold(task, cube, (held) => findRing(task, held, numbers));
  const [number] = numbers;
  const rows = cube.size === 3 ? [0, 2] : [0, 1, 2, 3];
  const outside = rows.flatMap((row) => findWays(task, { hold: [], cube, wishes: makeWishes(task, [{ number, side: 'F', row }]) }));
  if (cube.size !== 3) return outside;
  const middle = waysWithShortestHold(task, cube, (held) => {
    const [, [, centre]] = readSide(held, task.boxes, 'F');
    return fits(task, centre, number) && makeWishes(task, [{ number, side: 'F', row: 1 }]);
  });
  return [...outside, ...middle];
}

/** A story goes round the middle of the cube, and the middle boxes say which line belongs where. */
function findRing(task, held, numbers) {
  const free = RING.map((side) => ({ side, centre: readSide(held, task.boxes, side)[1][1] }));
  const places = numbers.map((number) => {
    const i = free.findIndex(({ centre }) => fits(task, centre, number));
    return i === -1 ? null : { number, side: free.splice(i, 1)[0].side, row: 1 };
  });
  return places.every(Boolean) && makeWishes(task, places);
}

const fits = (task, { text, isUpright }, number) => text === task.lines[number].boxes[1] && (isUpright || !task.isReal);

/** Try every way of holding the cube, and keep the ones that need the fewest whole-cube turns and really work. */
function waysWithShortestHold(task, cube, findWishes) {
  const found = [];
  for (const hold of HOLDS) {
    if (found.length > 0 && hold.length > found[0].placement.hold.length) break;
    const held = cube.clone().turnAll(hold);
    const wishes = findWishes(held);
    if (wishes) found.push(...findWays(task, { hold, cube: held, wishes }));
  }
  return found;
}

/** One piece can carry the end of one line and the beginning of the next, so we sort by position. */
function makeWishes(task, places) {
  const wishes = new Map();
  const edge = task.size - 1; // Where the outside is: see engine/cube.js.
  for (const { number, side, row } of places) {
    const { normal, right, up } = FACES[side];
    task.lines[number].boxes.forEach((text, column) => {
      const position = normal.map((n, i) => edge * n + right[i] * (2 * column - edge) + up[i] * (edge - 2 * row) || 0);
      const key = String(position);
      if (!wishes.has(key)) wishes.set(key, { position, texts: [] });
      wishes.get(key).texts.push({ side, row, column, line: number, text });
    });
  }
  return [...wishes.values()];
}

// ---- Which pieces could go there? ----

/** Every choice of pieces for one placement, with a quick guess of its length. Empty if a box is missing. */
function findWays(task, placement) {
  const { cube, wishes } = placement;
  const { spotOf } = spotsFor(cube.size);
  const isCentre = ({ position }) => position.filter(Boolean).length === 1;
  const choices = wishes.filter((wish) => !isCentre(wish)).map((wish) => findOptions(task, cube, wish));
  // On real stickers the middle box can be twisted, so it has to be kept straight.
  const centres = task.isReal ? wishes.filter(isCentre).map((wish) => {
    const piece = cube.pieces.find(({ position }) => String(position) === String(wish.position));
    return { wish, piece, start: spotOf(piece), goal: spotOf(piece), distance: 0, isCentre: true };
  }) : [];
  const ways = choices.reduce((all, options) => all.flatMap((chosen) => options
    .filter(({ piece }) => chosen.every((other) => other.piece !== piece))
    .map((option) => [...chosen, option])), [[]]);
  return ways.map((chosen) => ({
    placement, tokens: [...centres, ...chosen], guess: chosen.reduce((sum, { distance }) => sum + distance, 0),
  }));
}

function findOptions(task, cube, wish) {
  const { spotOf, distanceOf } = spotsFor(cube.size);
  const count = wish.position.filter((value) => Math.abs(value) === cube.size - 1).length;
  return cube.pieces.filter((piece) => kindOf(piece) === count).flatMap((piece) => orientationsAt(piece, wish.position)
    .filter((orientation) => wish.texts.every((want) => shows(task, piece, orientation, want)))
    .map((orientation) => {
      const [start, goal] = [spotOf(piece), spotOf(piece, orientation)];
      return { wish, piece, start, goal, distance: distanceOf(count, start, goal) };
    })).sort((a, b) => a.distance - b.distance).slice(0, OPTIONS_PER_PLACE);
}

/** Held like this, does the piece show the text on that side? */
function shows(task, piece, orientation, { side, text }) {
  const home = piece.stickers.find((face) => String(applyOrientation(orientation, FACES[face].normal)) === String(FACES[side].normal));
  return Boolean(home) && task.boxes[placeOf(piece.id, home, task.size)] === text
    && (!task.isReal || String(applyOrientation(orientation, FACES[home].up)) === String(FACES[side].up));
}

// ---- The turns ----

/** Adds `parts`, a list of { turns, tokens }: some turns, and the boxes that are in place afterwards. */
function solveWay(way) {
  const { tokens, placement: { cube } } = way;
  const spots = spotsFor(cube.size);
  const kinds = tokens.map(({ piece }) => kindOf(piece));
  const together = spots.findTurns(kinds, tokens.map(({ start }) => start), tokens.map(({ goal }) => goal), TOGETHER);
  const parts = together ? splitTogether(spots, tokens, kinds, together) : solveOneByOne(spots, tokens);
  return { ...way, parts, length: parts.flatMap(({ turns }) => turns).reduce((sum, turn) => sum + turn.turns, 0) };
}

/** Always bring the box that needs the fewest turns now, without losing the ones that are right. */
function solveOneByOne({ findTurns, spotsAfter }, tokens) {
  const kept = tokens.filter(({ isCentre }) => isCentre);
  let waiting = tokens.filter(({ isCentre }) => !isCentre);
  let now = new Map(tokens.map((token) => [token, token.start]));
  const parts = [];
  while (waiting.length > 0) {
    const tries = waiting.map((token) => {
      const group = [...kept, token];
      return { token, turns: findTurns(group.map(({ piece }) => kindOf(piece)), group.map((each) => now.get(each)), group.map(({ goal }) => goal)) };
    });
    const { token, turns } = tries.reduce((a, b) => (b.turns.length < a.turns.length ? b : a));
    if (turns.length > 0) parts.push({ turns, tokens: [token] });
    now = new Map(tokens.map((each) => [each, spotsAfter([kindOf(each.piece)], [now.get(each)], turns)[0]]));
    kept.push(token);
    waiting = waiting.filter((each) => each !== token);
  }
  return parts;
}

/** A short way moves several boxes at once. We cut it where the next box comes to rest. */
function splitTogether({ spotsAfter }, tokens, kinds, turns) {
  const spots = turns.map((_, i) => spotsAfter(kinds, tokens.map(({ start }) => start), turns.slice(0, i + 1)));
  const restsAt = tokens.map(({ goal }, t) => spots.findLastIndex((each) => each[t] !== goal) + 1);
  const parts = [];
  let from = 0;
  turns.forEach((_, i) => {
    const resting = tokens.filter(({ isCentre, start, goal }, t) => !isCentre && restsAt[t] === i && (i > 0 || start !== goal));
    if (resting.length === 0) return;
    parts.push({ turns: turns.slice(from, i + 1), tokens: resting });
    from = i + 1;
  });
  return parts;
}

// ---- Steps with words ----

function describe(task, cube, numbers, { hold, wishes }, parts) {
  const steps = [];
  if (hold.length > 0) steps.push(describeHold(task, numbers, wishes, hold, cube));
  const now = cube.clone().turnAll(hold);
  const settled = [];
  for (const { turns, tokens } of parts) {
    steps.push(describeStep({ task, cube: now, turns, tokens, settled }));
    now.turnAll(turns);
    settled.push(...tokens);
  }
  return steps;
}
