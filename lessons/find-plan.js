// Works out what a hint should suggest from where she is now.
//
// She might ask in the middle of a sequence. Then the cube looks messy, and a
// fresh plan would tell her to start all over again. So we first look back at
// her last few turns: if they are the beginning of a sequence, we carry on
// with it.

import { carryMove, invertMove, isWholeCubeTurn, joinLayers, tidyMoves } from '../engine/move.js';
import { toEngineMove } from '../controls/view-names.js';

const LOOK_BACK = { 2: 12, 3: 12, 4: 28 }; // The longest sequence on the 4x4 has 15 turns, and half turns may take two.
const isLongSequence = (step) => step.moves.length > 1;

/**
 * `solve(cube, limit)` gets a cube as she sees it and returns steps. It may
 * stop after `limit` turns. The answer is a list of steps with engine moves.
 * `skip` is how many moves of the first step she has already done.
 */
export function findPlan(session, names, solve) {
  const plan = (cube, limit) => solve(cube.seenWith(names), limit)
    .map((step) => ({ ...step, skip: 0, moves: step.moves.map((move) => toEngineMove(move, names)) }));

  const earlier = session.cube.clone();
  const { size } = session.cube;
  const lastTurns = session.done.slice(-LOOK_BACK[size]);
  const turns = withoutWholeTurns(lastTurns, size);
  const pasts = [];
  const recent = [];
  for (const move of turns.reverse()) {
    earlier.turn({ ...move, direction: -move.direction });
    recent.unshift(move);
    if (beginsAlike(plan(earlier, 0), recent)) {
      // The beginning of the plan is enough to see whether her turns fit.
      const steps = plan(earlier, recent.length);
      if (continuePlan(steps, recent)) return continuePlan(plan(earlier), recent);
    }
    pasts.push({ cube: earlier.clone(), turns: [...recent] });
  }
  // Perhaps she turned the whole cube halfway. Then we ignore how it is held.
  if (turns.length < lastTurns.length) {
    for (const past of pasts) {
      const carryOn = (steps) => continuePlan(withoutHolding(steps, size), past.turns);
      if (!beginsAlike(withoutHolding(plan(past.cube, 0), size), past.turns)) continue;
      if (carryOn(plan(past.cube, past.turns.length))) return carryOn(plan(past.cube));
    }
  }
  return plan(session.cube);
}

/** Her layer turns, written for the way she holds the cube now. */
function withoutWholeTurns(moves, size) {
  return moves.reduce((turns, move) => (isWholeCubeTurn(move, size)
    ? turns.map((turn) => carryMove(turn, move))
    : [...turns, move]), []);
}

/** On the 4x4 she may do a wide turn one layer at a time. */
const tidyTurns = (turns) => joinLayers(tidyMoves(turns));

/** A quick look at the first turn saves a lot of work, because most plans begin in another way. */
function beginsAlike(steps, turns) {
  const [first] = tidyTurns(turns);
  return Boolean(first && steps[0]) && isSameTurn(first, steps[0].moves[0]);
}

/** If the turns end partway through a sequence of the plan, return the rest of it. */
function continuePlan(steps, turns) {
  const done = tidyTurns(turns);
  let position = 0;
  for (let i = 0; i < steps.length; i += 1) {
    const { moves } = steps[i];
    for (let skip = 0; skip < moves.length; skip += 1) {
      if (position === done.length) {
        const isInside = skip > 0 && isLongSequence(steps[i]);
        return isInside ? [{ ...steps[i], skip }, ...steps.slice(i + 1)] : null;
      }
      if (!isSameTurn(done[position], moves[skip])) return null;
      position += 1;
    }
  }
  return null;
}

/** The plan without its "turn the whole cube" steps, written for how she holds it now. */
function withoutHolding(steps, size) {
  const wholes = [];
  const kept = [];
  for (const step of steps) {
    if (step.moves.every((move) => isWholeCubeTurn(move, size))) wholes.unshift(...step.moves.map(invertMove).reverse());
    else kept.push({ ...step, moves: step.moves.map((move) => wholes.reduce(carryMove, move)) });
  }
  return kept;
}

function isSameTurn(a, b) {
  return a.axis === b.axis && String(a.layers) === String(b.layers)
    && a.turns === b.turns && (a.turns === 2 || a.direction === b.direction);
}

export function countTurns(steps, size) {
  // A half turn may take her two turns, so it counts as two.
  return steps.flatMap(({ moves }) => moves).filter((move) => !isWholeCubeTurn(move, size))
    .reduce((sum, move) => sum + move.turns, 0);
}
