// Works out which layer a drag means. No screen or 3D library is needed here,
// so all of it can be tested.

import { AXIS_NUMBER, FACES } from '../engine/faces.js';
import { layerNumbers } from '../engine/move.js';
import { axisDirection, cross } from './view-names.js';

const QUARTER = Math.PI / 2;
const SHORTEST_DRAG = 7; // pixels
const FLICK_SPEED = 2.2; // radians per second
const FLICK_REACH = 0.1; // how many seconds ahead a flick carries the layer
const LONGEST_REACH = 0.6;
const HELD_STILL = 100; // milliseconds without moving, which means it was not a flick
const RECENT = 80;

/** Which sticker is at this point on the outside of the cube? Pieces are 1 wide. */
export function stickerAt(point, size) {
  const half = size / 2;
  const axisNumber = point.map(Math.abs).reduce((best, value, i, all) => (value > all[best] ? i : best), 0);
  const face = Object.keys(FACES).find((name) =>
    AXIS_NUMBER[FACES[name].axis] === axisNumber && FACES[name].sign === Math.sign(point[axisNumber]));
  const layers = layerNumbers(size);
  const position = point.map((value) =>
    layers[Math.min(size - 1, Math.max(0, Math.floor(value + half)))]);
  return { face, position, point };
}

/**
 * A sticker can only slide two ways, so there are two possible turns.
 * `toScreen` says where a point of the cube is on the screen, in pixels.
 * `perRadian` is how the touched sticker moves on screen as that layer turns.
 */
export function possibleTurns({ face, position, point }, size, toScreen) {
  const outwards = FACES[face].normal;
  return ['x', 'y', 'z'].filter((axis) => axis !== FACES[face].axis).map((axis) => {
    const slide = cross(axisDirection(axis), outwards);
    const ahead = toScreen(point.map((value, i) => value + slide[i] * 0.05));
    const behind = toScreen(point.map((value, i) => value - slide[i] * 0.05));
    const halfWidth = size / 2;
    return {
      axis,
      layers: [position[AXIS_NUMBER[axis]]],
      perRadian: [0, 1].map((i) => ((ahead[i] - behind[i]) / 0.1) * halfWidth),
    };
  });
}

/**
 * Choose the turn that matches the drag, or null if it is not clear yet.
 *
 * We compare the angle between the drag and each of the two ways the sticker
 * can slide. On a steep face those two ways look nearly the same on screen, so
 * what matters is how close the drag is to one compared with the other.
 */
export function chooseTurn(turns, drag) {
  const distance = length(drag);
  if (distance < SHORTEST_DRAG) return null;
  const [best, other] = turns
    .map((turn) => ({ turn, away: angleBetween(turn.perRadian, drag) }))
    .sort((a, b) => a.away - b.away);

  // A hand wobbles by a pixel or two, which matters less in a longer drag.
  const wobble = 3 / distance;
  if (other.away - best.away < wobble) return null;
  // 0 means exactly along the best way, and 0.5 means halfway between the two.
  const doubt = best.away / (best.away + other.away);
  const allowed = distance < 16 ? 0.3 : distance < 36 ? 0.38 : 0.45;
  return doubt < allowed ? best.turn : null;
}

/** Where the layer begins to follow the finger, so that it does not jump. */
export function followFrom(start, drag) {
  const part = SHORTEST_DRAG / length(drag);
  return [start[0] + drag[0] * part, start[1] + drag[1] * part];
}

/** How far has the layer turned after this drag? */
export function dragAngle(turn, drag, shortestRadian) {
  // Seen edge-on, a tiny drag would spin the layer wildly, so we limit that.
  const pixels = Math.max(length(turn.perRadian), shortestRadian);
  return dot(turn.perRadian, drag) / (length(turn.perRadian) * pixels);
}

/**
 * How fast was the layer turning when she let go, in radians per second?
 * `path` is a list of { time, angle } with times in milliseconds.
 */
export function speedAtRelease(path, now) {
  const last = path.at(-1);
  if (path.length < 2 || now - last.time > HELD_STILL) return 0;
  // Slow computers report fewer points, so we always use at least two.
  const recent = path.filter(({ time }) => now - time < RECENT);
  const first = recent.length >= 2 ? recent[0] : path.at(-2);
  return (last.angle - first.angle) / Math.max(0.008, (now - first.time) / 1000);
}

/** When she lets go, how many quarter turns should the layer end on? */
export function restingQuarters(angle, speed) {
  if (Math.abs(speed) < FLICK_SPEED) return Math.round(angle / QUARTER) || 0;
  const reach = Math.max(-LONGEST_REACH, Math.min(LONGEST_REACH, speed * FLICK_REACH));
  const quarters = Math.round((angle + reach) / QUARTER) || 0;
  const flicksOnward = Math.sign(speed) === Math.sign(angle);
  return quarters === 0 && flicksOnward ? Math.sign(speed) : quarters;
}

/** The move for a number of quarter turns, or null if it ends where it began. */
export function moveFromQuarters({ axis, layers }, quarters) {
  const left = ((quarters % 4) + 4) % 4;
  if (left === 0) return null;
  if (left === 2) return { axis, layers, direction: Math.sign(quarters), turns: 2 };
  return { axis, layers, direction: left === 1 ? 1 : -1, turns: 1 };
}

// The angle between two lines, from 0 to a quarter turn. Which way along the
// line does not matter.
function angleBetween(a, b) {
  return Math.acos(Math.min(1, Math.abs(dot(a, b)) / (length(a) * length(b))));
}

function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1];
}

function length(a) {
  return Math.hypot(a[0], a[1]);
}
