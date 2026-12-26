// Makes the list of steps behind every hint and every "Watch it solve".
//
// A goal is { hints, steps, isDone }, just like a level. `hints` is 'method'
// (the way she is learning), 'shortest' (as few turns as the solver can find) or
// 'words'. A goal with words makes its own plan: see words/word-task.js.

import { toEngineMove } from '../controls/view-names.js';
import { AXIS_NUMBER } from '../engine/faces.js';
import { FEW } from '../solver/few-turns.js';
import { methodFor } from '../solver/methods.js';
import { findPlan } from './find-plan.js';

/** The goal in free play: solve it, the way the lessons teach. */
export const SOLVE_IT = { hints: 'method', steps: (cube, limit) => methodFor(cube.size).solve(cube, undefined, limit), isDone: (cube) => cube.isSolved() };

export async function makePlan({ session, names, goal, solver }) {
  const steps = await {
    words: () => goal.plan(session.cube, names),
    shortest: () => planShortest(session.cube, names, solver),
    method: () => findPlan(session, names, goal.steps),
  }[goal.hints]();
  checkPlan(steps, session.cube, goal, names);
  return steps;
}

async function planShortest(cube, names, solver) {
  const moves = await solver.findShort(cube.seenWith(names));
  const work = cube.clone();
  const kind = methodFor(cube.size).isShortest ? 'shortest' : moves.length <= FEW ? 'few' : 'short';
  return moves.map((seen) => {
    const move = toEngineMove(seen, names);
    const isTurning = ({ position }) => move.layers.includes(position[AXIS_NUMBER[move.axis]]);
    const focus = work.pieces.filter(isTurning).map(({ id }) => id);
    work.turn(move);
    return { kind, stage: kind, moves: [move], focus, skip: 0 };
  });
}

/** Nothing is shown to her before it has been tried on a copy of her cube. */
function checkPlan(steps, cube, goal, names) {
  const copy = cube.clone();
  // Words that were found stay found. So they need a goal of their own, and a look after every turn.
  const trial = goal.copy?.() ?? goal;
  for (const move of steps.flatMap(({ moves, skip }) => moves.slice(skip))) {
    copy.turn(move);
    if (goal.copy) trial.isDone(copy, names);
  }
  if (!trial.isDone(copy, names)) throw new Error('This plan does not reach the goal.');
}
