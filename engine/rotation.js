// Quarter turns using whole numbers only.
//
// A piece's orientation is a 3x3 grid of 0, 1 and -1. Computers make tiny
// rounding errors with decimals, so using whole numbers keeps the cube exact
// even after a million turns.

export const NO_ROTATION = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

// One quarter turn anticlockwise, seen from the plus end of each axis.
const QUARTER_TURN = {
  x: ([x, y, z]) => [x, minus(z), y],
  y: ([x, y, z]) => [z, y, minus(x)],
  z: ([x, y, z]) => [minus(y), x, z],
};

// JavaScript has a "-0" which is not quite the same as 0, so we avoid it.
function minus(number) {
  return number === 0 ? 0 : -number;
}

/** Turn a position or direction. `quarters` may be negative. */
export function turnVector(vector, axis, quarters) {
  const times = ((quarters % 4) + 4) % 4;
  let result = [...vector];
  for (let i = 0; i < times; i += 1) result = QUARTER_TURN[axis](result);
  return result;
}

/** Turn an orientation. Its columns say where the piece's own x, y, z now point. */
export function turnOrientation(orientation, axis, quarters) {
  const columns = [0, 1, 2].map((c) =>
    turnVector(orientation.map((row) => row[c]), axis, quarters));
  return [0, 1, 2].map((r) => columns.map((column) => column[r]));
}

/** Where does one of the piece's own directions point now? */
export function applyOrientation(orientation, direction) {
  return orientation.map((row) =>
    row[0] * direction[0] + row[1] * direction[1] + row[2] * direction[2]);
}
