// Plays a saved game again and writes down the cube after every turn. All
// the coach's judgements start from here, so they always rest on real turns.
//
// `steps` are her turns as she saw them. `states[i]` is the cube before step i,
// and the last state is the cube at the end.

import { Cube } from '../engine/cube.js';
import { invertMove, isWholeCubeTurn } from '../engine/move.js';
import { parseMoves } from '../engine/notation.js';
import { methodFor } from '../solver/methods.js';
import { Recording, START_VIEW } from './recording.js';
import { toSeenSteps } from './seen-moves.js';

// The turn of a whole solved cube that puts white where each side was.
const WHITE_TO = { U: '', F: "x'", B: 'x', R: 'z', L: "z'", D: 'x2' };

export function readStory(game) {
  const { size, scramble } = game;
  const recording = Recording.fromSaveData(game, size);
  const entries = recording.path;
  const steps = toSeenSteps(entries, size)
    .map((step) => ({ ...step, isLayer: !step.isRoll && !isWholeCubeTurn(step.move, size) }));
  const scrambleMoves = parseMoves(scramble, size);
  const play = (layer) => playAll(steps, new Cube(size)
    .turnAll([...parseMoves(WHITE_TO[layer], size), ...scrambleMoves])
    .seenWith(entries[0]?.names ?? START_VIEW));
  return { size, scramble, recording, steps, play, states: play('U') };
}

/**
 * Every turn as it happened, also the ones she took back, for the replay:
 * { cube, steps }. An undo is shown as the turn backwards.
 */
export function readTimeline({ size, recording, scramble }) {
  const [done, undone] = [[], []];
  const entries = recording.events.flatMap((event, i) => {
    if (['help', 'found'].includes(event.kind)) return [];
    if (event.move) {
      done.push(event.move);
      undone.length = 0;
      return [{ ...event, event: i }];
    }
    const isUndo = event.kind === 'undo';
    const move = (isUndo ? done : undone).pop();
    if (!move) return [];
    (isUndo ? undone : done).push(move);
    return [{ ...event, event: i, move: isUndo ? invertMove(move) : move }];
  });
  const cube = new Cube(size).turnAll(parseMoves(scramble, size));
  return { cube: cube.seenWith(entries[0]?.names ?? START_VIEW), steps: toSeenSteps(entries, size) };
}

function playAll(steps, start) {
  const states = [start];
  for (const { move } of steps) states.push(states.at(-1).clone().turn(move));
  return states;
}

/**
 * Which side did she build first? Starting with another colour is just as
 * good. We then pretend that colour is white, so all the rules fit her solve.
 *
 * Another side may come together by accident for a moment. Hers is the one
 * that is whole for the longest part of the game.
 */
export function followHerColour(story) {
  const { hasBase } = methodFor(story.size);
  const stories = Object.keys(WHITE_TO).map((layer) => {
    const states = layer === 'U' ? story.states : story.play(layer);
    return { ...story, layer, states, wholeTimes: states.reduce((sum, cube) => sum + Number(hasBase(cube)), 0) };
  });
  return stories.reduce((best, each) => (each.wholeTimes > best.wholeTimes ? each : best));
}

/** How many layer turns there are between two places in the story. */
export function countLayerTurns(steps, from, to) {
  return steps.slice(from, to).filter(({ isLayer }) => isLayer).length;
}

/**
 * A text that is the same for two cubes with the same pattern, however they
 * are held. We look at everything from one corner that never "moves".
 */
export function patternOf(cube) {
  const { orientation } = cube.pieces[0];
  const look = (vector) => [0, 1, 2].map((c) => orientation.reduce((sum, row, r) => sum + row[c] * vector[r], 0));
  return cube.pieces.flatMap((piece) => piece.stickers.map((colour) => {
    const direction = STICKER_DIRECTION[colour];
    const points = piece.orientation.map((row) => row.reduce((sum, value, i) => sum + value * direction[i], 0));
    return `${look(piece.position)}|${look(points)}|${colour}`;
  })).sort().join(' ');
}
const STICKER_DIRECTION = { U: [0, 1, 0], D: [0, -1, 0], R: [1, 0, 0], L: [-1, 0, 0], F: [0, 0, 1], B: [0, 0, -1] };
