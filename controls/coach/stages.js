// Splits a game into the stages of the step-by-step way, such as the white
// layer and the last corners. A stage ends the first time its goal is reached.
//
// A stage is { name, part, from, to, turns, milliseconds, plan, zibTurns, arrows }.
// `from` and `to` are places in the story. `plan` is how many turns the
// step-by-step way needs from the same start.

import { countTurns } from '../lessons/find-plan.js';
import { parseMoves } from '../engine/notation.js';
import { findStage, methodFor } from '../solver/methods.js';
import { countLayerTurns } from './story.js';

/** The stages of a puzzle. A level may end before the cube is solved. */
function goalsFor(size, level) {
  const { stages, levelStages } = methodFor(size);
  const own = levelStages.find(({ name }) => name === level?.stage);
  if (own) return [own];
  const last = stages.findIndex(({ name }) => name === level?.stage);
  return last === -1 ? stages : stages.slice(0, last + 1);
}

/** `hasStages` is false for puzzles that are not solved stage by stage. */
export function findStages(story, hasStages, level = null) {
  const { states, steps } = story;
  if (!hasStages) return [describeStage(story, { name: 'whole', from: 0, to: steps.length, isDone: true })];
  const stages = [];
  let from = 0;
  for (const { name, part, isDone } of goalsFor(story.size, level)) {
    if (from === steps.length && from > 0) break;
    const to = states.findIndex((cube, i) => i >= from && isDone(cube));
    if (to !== from) stages.push(describeStage(story, { name, part, from, to: to === -1 ? steps.length : to, isDone: to !== -1 }));
    if (to === -1) break;
    from = to;
  }
  return stages;
}

/** Counts everything in one stage. `plan` is the number of turns Zib's way needs. */
export function describeStage(story, stage, plan = planFrom(story, stage.name, stage.from).turns) {
  const { steps, recording } = story;
  const { from, to } = stage;
  const mine = steps.slice(from, to);
  const timeAt = (index) => steps[index - 1]?.at ?? 0;
  const [firstEvent, lastEvent] = [steps[from - 1]?.event ?? -1, steps[to - 1]?.event ?? -1];
  const isInside = (event, i) => i > firstEvent && i <= lastEvent;
  return {
    ...stage,
    turns: countLayerTurns(steps, from, to),
    milliseconds: recording.hasTimes ? timeAt(to) - timeAt(from) : null,
    zibTurns: mine.filter(({ by, isLayer }) => by === 'zib' && isLayer).length,
    arrows: recording.events.filter((event, i) => isInside(event, i) && event.help === 'arrow').length,
    plan,
  };
}

/** The best way the game knows from one place in the story to the end of a stage. */
export function planFrom({ states, size }, name, from) {
  const method = methodFor(size);
  if (!method) return { moves: [], turns: null };
  const cube = states[from];
  if (name === 'whole') {
    const moves = parseMoves(method.findShort(cube), size);
    return { moves, turns: countTurns([{ moves }], size) };
  }
  const steps = solveStage(cube, name);
  return { moves: steps.flatMap(({ moves }) => moves), turns: countTurns(steps, size) };
}

export function goalOf(name, size) {
  return findStage(size, name)?.isDone ?? ((cube) => cube.isSolved());
}

/** The steps from this cube to the end of a stage, as she learns them. */
export function solveStage(cube, name) {
  const own = findStage(cube.size, name)?.solve;
  return own ? own(cube) : methodFor(cube.size).solve(cube, goalOf(name, cube.size));
}
