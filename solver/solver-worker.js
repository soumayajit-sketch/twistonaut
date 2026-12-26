// Runs the heavy search away from the screen, so the game never freezes.

import { Cube } from '../engine/cube.js';
import { methodFor } from './methods.js';

self.onmessage = ({ data: { id, size, pieces } }) => {
  try {
    self.postMessage({ id, text: methodFor(size).findShort(Cube.fromPieceData(size, pieces)) });
  } catch (problem) {
    self.postMessage({ id, problem: problem.message });
  }
};
