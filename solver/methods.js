// One place that knows how each cube size is solved. Lessons, hints and the
// coach ask here, so they work for every size that has a method.
//
//   solve(cube, isDone, limit)   the step-by-step way, as she learns it
//   findShort(cube)              a short way, as text. The 2x2 way is the shortest there is
//   isShortest                   may we call it "the shortest way"?
//   stages                       in order: { name, part, isDone, keeps }
//                                `keeps` is what should be whole again after each sequence
//   levelStages                  goals that only one level has, with their own way to solve them
//   sequences                    the move sequences she learns for this size
//   hasBase                      the first thing she builds, to see which colour she began with.
//                                A number says how sure we can be
//   countFitting(cube)           how many pieces are in place, and `fitting` says which

import * as way2 from './method-2x2.js';
import * as way3 from './method-3x3.js';
import * as way4 from './method-4x4.js';
import { findFewTurns } from './few-turns.js';
import { findShortest } from './shortest-2x2.js';
import { findShortWay } from './two-phase-3x3.js';

const addTo = (stages, parts) => stages.map((stage) => ({ ...stage, ...parts[stage.name] }));

const METHODS = {
  2: {
    solve: way2.solveByMethod,
    findShort: findShortest,
    isShortest: true,
    stages: addTo(way2.STAGES, {
      white: { part: 'first' },
      yellow: { part: 'last', keeps: way2.hasWhiteLayer },
      last: { part: 'last', keeps: way2.hasWhiteLayer },
    }),
    levelStages: [],
    sequences: ['twist', 'sunny', 'swap'],
    hasBase: way2.hasWhiteLayer,
    countFitting: (cube) => way2.fittingWhiteCorners(cube).length,
    fitting: 'corners',
  },
  3: {
    solve: way3.solveByMethod,
    findShort: (cube) => findFewTurns(cube) ?? findShortWay(cube), // Small puzzles need no big tables.
    isShortest: false,
    stages: addTo(way3.STAGES, {
      daisy: { part: 'first' },
      cross: { part: 'first' },
      corners: { part: 'first', keeps: way3.hasCross },
      middle: { part: 'middle', keeps: way3.hasFirstLayer },
      yellowCross: { part: 'last', keeps: way3.hasTwoLayers },
      yellowFace: { part: 'last', keeps: way3.hasTwoLayers },
      lastCorners: { part: 'last', keeps: way3.hasTwoLayers },
      lastEdges: { part: 'last', keeps: way3.hasTwoLayers },
    }),
    // The daisy level asks for four real petals, even if a white edge is home already.
    levelStages: [{ name: 'petals', part: 'first', isDone: way3.hasFullDaisy, solve: (cube) => way3.solveDaisy(cube) }],
    sequences: ['twist', 'slideRight', 'slideLeft', 'sandwich', 'sunny', 'swap', 'carousel'],
    hasBase: way3.hasCross,
    countFitting: way3.countHome,
    fitting: 'pieces',
  },
  4: {
    solve: way4.solveByMethod,
    findShort: way4.findShortWay,
    isShortest: false,
    stages: addTo(way4.STAGES, {
      whiteCentre: { part: 'centres' },
      yellowCentre: { part: 'centres' },
      centres: { part: 'centres' },
      twins: { part: 'pairs', keeps: way4.hasCentres },
      lastTwins: { part: 'pairs', keeps: way4.hasCentres },
      daisy: { part: 'first', keeps: way4.isReduced },
      cross: { part: 'first', keeps: way4.isReduced },
      corners: { part: 'first', keeps: way4.hasCross },
      middle: { part: 'middle', keeps: way4.hasFirstLayer },
      yellowCross: { part: 'last', keeps: way4.hasTwoLayers },
      yellowFace: { part: 'last', keeps: way4.hasTwoLayers },
      lastCorners: { part: 'last', keeps: way4.hasTwoLayers },
      lastEdges: { part: 'last', keeps: way4.hasTwoLayers },
    }),
    levelStages: [],
    sequences: ['lift', 'bigLift', 'handshake', 'flipFlop', 'twist', 'slideRight', 'slideLeft', 'sandwich', 'pancake', 'sunny', 'swap', 'carousel', 'teleport'],
    // She may build two centres in any order, but the cross shows what she calls the first layer.
    hasBase: (cube) => (way4.hasCross(cube) ? 1000 : way4.hasWhiteCentre(cube)),
    countFitting: way4.countFitting,
    fitting: 'joined',
  },
};

/** The method for a cube size, or null if there is none. */
export const methodFor = (size) => METHODS[size] ?? null;

/** One stage by its name, or null. */
export function findStage(size, name) {
  const method = methodFor(size);
  return method && ([...method.stages, ...method.levelStages].find((stage) => stage.name === name) ?? null);
}
