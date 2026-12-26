// The game asks for solutions here. Only the cube itself is sent to the
// search, never the scramble or her turns, so an answer is always worked out.
// Every answer is tried on a copy of the cube before anybody sees it.

import { parseMoves } from '../engine/notation.js';
import { methodFor } from './methods.js';

const findShort = (cube) => methodFor(cube.size).findShort(cube);

export class Solver {
  constructor() {
    this.waiting = new Map();
    this.nextId = 1;
    this.worker = this.startWorker();
  }

  /** A promise for the moves of a short solution. */
  async findShort(cube) {
    const moves = parseMoves(await this.search(cube), cube.size);
    if (!cube.clone().turnAll(moves).isSolved()) throw new Error('The solver gave an answer that does not work.');
    return moves;
  }

  search(cube) {
    if (!this.worker) return Promise.resolve().then(() => findShort(cube));
    return new Promise((resolve, reject) => {
      const id = this.nextId;
      this.nextId += 1;
      this.waiting.set(id, { cube, resolve, reject });
      this.worker.postMessage({ id, size: cube.size, pieces: cube.toPieceData() });
    });
  }

  startWorker() {
    try {
      const worker = new Worker(new URL('./solver-worker.js', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }) => this.receive(data);
      worker.onerror = () => this.manageWithoutWorker();
      return worker;
    } catch {
      return null;
    }
  }

  receive({ id, text, problem }) {
    const { resolve, reject } = this.waiting.get(id);
    this.waiting.delete(id);
    if (problem) reject(new Error(problem));
    else resolve(text);
  }

  // Some browsers do not allow workers here. The search still works, but the
  // picture may stop for a moment.
  manageWithoutWorker() {
    this.worker = null;
    for (const { cube, resolve } of this.waiting.values()) resolve(findShort(cube));
    this.waiting.clear();
  }
}
