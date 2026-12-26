// The six faces of the cube and where they point.
//
// Imagine holding the cube in front of you:
//   x grows to the right, y grows upwards, z grows towards you.
//
// "right" and "up" say which way is right and up when you look straight at
// that face. U is seen with the back at the top, D with the front at the top.

export const FACES = {
  U: { axis: 'y', sign: +1, normal: [0, 1, 0], right: [1, 0, 0], up: [0, 0, -1] },
  R: { axis: 'x', sign: +1, normal: [1, 0, 0], right: [0, 0, -1], up: [0, 1, 0] },
  F: { axis: 'z', sign: +1, normal: [0, 0, 1], right: [1, 0, 0], up: [0, 1, 0] },
  D: { axis: 'y', sign: -1, normal: [0, -1, 0], right: [1, 0, 0], up: [0, 0, 1] },
  L: { axis: 'x', sign: -1, normal: [-1, 0, 0], right: [0, 0, 1], up: [0, 1, 0] },
  B: { axis: 'z', sign: -1, normal: [0, 0, -1], right: [-1, 0, 0], up: [0, 1, 0] },
};

export const FACE_NAMES = Object.keys(FACES);

export const AXIS_NUMBER = { x: 0, y: 1, z: 2 };

/** Which face does this direction point to? [0, 1, 0] gives 'U'. */
export function faceFromDirection(direction) {
  return FACE_NAMES.find((name) =>
    FACES[name].normal.every((value, i) => value === direction[i]));
}
