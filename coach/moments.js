// Finds the moments that cost her turns. Each one is a fact about her turns:
//
//   undone        a turn, and then the same turn back
//   circle        after some turns the cube looked just as before
//   threeForOne   three turns one way, where one turn the other way does it
//   otherSide     a sequence done from another side than the one that helps
//   apart         the finished layer came apart and was not mended by a sequence
//   anotherWay    a stage that took many more turns than the step-by-step way
//
// A moment is { kind, stage, from, to, turns, saved, better }. `better` is a list of
// moves from the same place to the same goal, tried here before she sees it.
//
// We are careful: a sequence may break a finished layer on its way, and other
// methods are welcome. So we only speak when turns were really spent.

import { toEngineMove } from '../controls/view-names.js';
import { isSameLayer, withoutWholeTurns } from '../engine/move.js';
import { findStage, methodFor } from '../solver/methods.js';
import { countTurns } from '../lessons/find-plan.js';
import { goalOf, planFrom, solveStage } from './stages.js';
import { countLayerTurns, patternOf } from './story.js';

const LONGEST_SEQUENCE = { 2: 17, 3: 21, 4: 28 }; // Turns. Longer than nearly any sequence people use.
const WORTH_SAYING = 2; // Turns saved.
export const MANY_MORE = { turns: 6, share: 0.5 };

/** Returns { slips, others }. Slips are clear cases. `others` are only "another way". */
export function findMoments(story, stages, sequences) {
  // A sequence she did completely belongs together. Its last turn may cancel
  // the next one, but that is how the lessons teach it, so it is no slip.
  const cutsSequence = ({ from, to }) => sequences.some((each) => each.isWhole
    && from < each.to && to > each.from && (from > each.from || to < each.to));
  // The last turn of one stage and the first turns of the next have different goals.
  const crossesStages = ({ from, to }) => stages.some((stage) => stage.to > from && stage.to < to);
  const circles = findCircles(story).filter((circle) => !cutsSequence(circle));
  const slips = keepReal(story, stages, [
    ...circles,
    ...findThreeForOne(story, circles).filter((moment) => !cutsSequence(moment) && !crossesStages(moment)),
    ...findOtherSide(story, stages, sequences),
    ...findApart(story, stages),
  ]);
  const others = findAnotherWay(story, stages, slips).map((moment) => finishMoment(story, stages, moment)).filter((moment) => isReal(story, moment));
  return { slips, others };
}

/** Only the slips that every puzzle has: turning back, circles, and three turns for one. */
export function findPlainSlips(story, stages, isFair) {
  const circles = findCircles(story).filter(isFair);
  return keepReal(story, stages, [...circles, ...findThreeForOne(story, circles).filter(isFair)]);
}

const isReal = (story, moment) => moment.saved > 0 && reachesTheSame(story, moment);

function keepReal(story, stages, moments) {
  return withoutOverlaps(moments.map((moment) => finishMoment(story, stages, moment)).filter((moment) => isReal(story, moment)));
}

export function finishMoment(story, stages, moment) {
  const { steps } = story;
  const turns = countLayerTurns(steps, moment.from, moment.to);
  const stage = stages.find(({ from, to }) => moment.from >= from && moment.from < to)?.name;
  return { stage, ...moment, turns, saved: turns - countTurns([{ moves: moment.better }], story.size) };
}

/** Try the better way on a copy: it must give the same cube, or reach the same goal. */
function reachesTheSame({ states, size }, { kind, stage, from, to, better }) {
  const cube = states[from].clone().turnAll(better);
  const hasGoal = ['otherSide', 'apart', 'anotherWay'].includes(kind);
  return hasGoal ? goalOf(stage, size)(cube) : patternOf(cube) === patternOf(states[to]);
}

/** Keep the ones that cost the most, and never talk about the same turns twice. */
function withoutOverlaps(moments) {
  const kept = [];
  for (const moment of [...moments].sort((a, b) => b.saved - a.saved)) {
    if (kept.every(({ from, to }) => moment.to <= from || moment.from >= to)) kept.push(moment);
  }
  return kept;
}

const isHers = (steps, from, to) => steps.slice(from, to).every(({ by }) => by === 'her');

function findCircles({ states, steps }) {
  const patterns = states.map(patternOf);
  const moments = [];
  let from = 0;
  while (from < steps.length) {
    const to = steps[from].isLayer ? lastPlaceWith(patterns, steps, from) : from;
    if (to > from && isHers(steps, from, to)) {
      const kind = countLayerTurns(steps, from, to) === 2 ? 'undone' : 'circle';
      moments.push({ kind, from, to, better: [] });
    }
    from = Math.max(to, from + 1);
  }
  return moments;
}

function lastPlaceWith(patterns, steps, from) {
  let to = patterns.lastIndexOf(patterns[from]);
  while (to > from && !steps[to - 1].isLayer) to -= 1; // Looking around afterwards is not part of it.
  return to;
}

function findThreeForOne({ steps, size }, circles) {
  const moments = [];
  const isFree = (place) => steps[place].isLayer && !circles.some(({ from, to }) => place >= from && place < to);
  for (let from = 0; from < steps.length; from += 1) {
    for (let to = from + 2; isFree(from) && to <= Math.min(steps.length, from + 4); to += 1) {
      const better = steps[to - 1].isLayer && isHers(steps, from, to)
        && threeAsOne(withoutWholeTurns(steps.slice(from, to).map(({ move }) => move), size));
      if (better) moments.push({ kind: 'threeForOne', from, to, better: [better] });
    }
  }
  return moments;
}

/** R R R is R', and so is R2 R. Returns the single turn, or null. */
function threeAsOne(turns) {
  const [first] = turns;
  const isOneWay = turns.every((turn) => isSameLayer(turn, first) && turn.direction === first.direction);
  const quarters = turns.reduce((sum, turn) => sum + turn.turns, 0);
  return isOneWay && quarters === 3 ? { ...first, turns: 1, direction: -first.direction } : null;
}

const stageAt = (stages, place) => stages.find(({ from, to }) => place >= from && place < to);

function findOtherSide({ states, steps }, stages, sequences) {
  return sequences.flatMap(({ name, names, from, isWhole }) => {
    const stage = stageAt(stages, from);
    if (!isWhole || !stage?.isDone || !isHers(steps, from, stage.to)) return [];
    if (!isFromOtherSide(states[from], names, name)) return [];
    const plan = solveStage(states[from].seenWith(names), stage.name);
    const better = plan.flatMap(({ moves }) => moves).map((move) => toEngineMove(move, names));
    return [{ kind: 'otherSide', sequence: name, from, to: stage.to, better }];
  });
}

/** Would the lesson turn the top first, before doing this sequence? */
export function isFromOtherSide(cube, names, name) {
  const seen = cube.seenWith(names);
  if (seen.isSolved()) return false;
  const [first] = methodFor(cube.size).solve(seen, undefined, 1);
  return first.kind.startsWith(`${name}Start`);
}

function findApart(story, stages) {
  const { states, steps, size } = story;
  const keepsOf = (stage) => findStage(size, stage.name)?.keeps;
  return stages.filter((stage) => stage.isDone && keepsOf(stage)).flatMap((stage) => {
    const isWhole = keepsOf(stage);
    const moments = [];
    let from = stage.from;
    for (let place = stage.from + 1; place <= stage.to; place += 1) {
      if (!isWhole(states[place])) continue;
      if (countLayerTurns(steps, from, place) > LONGEST_SEQUENCE[size] && isHers(steps, from, place)) {
        moments.push({ kind: 'apart', from, to: stage.to, away: countLayerTurns(steps, from, place), better: planFrom(story, stage.name, from).moves });
      }
      from = place;
    }
    return moments;
  }).filter((moment) => countLayerTurns(steps, moment.from, moment.to) - countTurns([{ moves: moment.better }], size) >= WORTH_SAYING);
}

/** Some good ways do later work early. Then one stage is long, but the whole is not. */
function wasMadeUpLater({ states, steps, size }, stages, stage) {
  const last = stages.filter(({ isDone }) => isDone).at(-1);
  const plan = countTurns(solveStage(states[stage.from], last.name), size);
  return countLayerTurns(steps, stage.from, last.to) - plan < MANY_MORE.turns;
}

function findAnotherWay(story, stages, slips) {
  return stages.filter((stage) => {
    const isExplained = slips.some(({ kind, stage: name }) => name === stage.name && ['otherSide', 'apart'].includes(kind));
    const extra = stage.turns - stage.plan;
    const isMany = extra >= Math.max(MANY_MORE.turns, stage.plan * MANY_MORE.share);
    return stage.plan !== null && stage.isDone && !isExplained && isMany && stage.zibTurns === 0
      && !wasMadeUpLater(story, stages, stage);
  }).map(({ name, from, to }) => ({ kind: 'anotherWay', stage: name, from, to, better: planFrom(story, name, from).moves }));
}
