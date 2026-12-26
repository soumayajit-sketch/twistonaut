// Which way is up for a text on the Word Cube? This is only counting, without
// any drawing, so it can be tested without a screen.

import { cross } from '../controls/view-names.js';
import { FACES, FACE_NAMES, faceFromDirection } from '../engine/faces.js';
import { applyOrientation } from '../engine/rotation.js';

/**
 * How many quarter turns (0 to 3, anticlockwise) a text needs to stand up
 * straight. `home` is the side its sticker started on, `orientation` is how
 * its piece is turned, and `names` says how she looks at the cube.
 *
 * "Straight" is the same as in readSide: what readSide reads from left to
 * right, she sees from left to right.
 */
export function quartersToStandUp(home, orientation, names) {
  const { normal, up } = FACES[home];
  const side = faceFromDirection(applyOrientation(orientation, normal));
  const seenSide = FACE_NAMES.find((name) => names[name] === side);
  const wanted = String(fromHerView(FACES[seenSide].up, names));
  let direction = up;
  for (let quarters = 0; quarters < 4; quarters += 1) {
    if (String(applyOrientation(orientation, direction)) === wanted) return quarters;
    direction = cross(normal, direction);
  }
  throw new Error('A text has no way to stand up.');
}

/** A direction as she sees it, written in the engine's x, y and z. */
function fromHerView([x, y, z], names) {
  const [right, top, front] = [names.R, names.U, names.F].map((face) => FACES[face].normal);
  return [0, 1, 2].map((i) => x * right[i] + y * top[i] + z * front[i]);
}
