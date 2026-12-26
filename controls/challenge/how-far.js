// How far she got when the time was up. It counts words and sentences she has
// found, or the turns that are left by Zib's way.

import { parseMoves } from '../engine/notation.js';
import { countTurns } from '../lessons/find-plan.js';
import { CubeSession } from '../engine/cube-session.js';
import { methodFor } from '../solver/methods.js';
import { countOf, turnsOf } from '../coach/words.js';

/** Turns that Zib would still need from here. */
function turnsToGo({ level }, cube) {
  const { size } = level;
  const steps = level.hints === 'shortest' ? [{ moves: parseMoves(methodFor(size).findShort(cube), size) }] : level.steps(cube);
  return countTurns(steps, size);
}

/** One true sentence. */
export function describeHowFar(run) {
  const { words, puzzle: { session, turns } } = run;
  if (turns === 0) return 'You were still looking around. Looking first is a good habit.';
  if (words) {
    const found = words.found.filter(Boolean).length;
    const what = words.kind === 'story' || words.carries === 'word' ? 'sentence' : 'word';
    if (words.lines.length === 1) return `You made ${turnsOf(turns)} on the way to your ${what}.`;
    return `You had ${found} of ${countOf(words.lines.length, what)} in place, after ${turnsOf(turns)}.`;
  }
  const atStart = turnsToGo(run, new CubeSession(run.level.size, session.scramble).cube);
  const now = turnsToGo(run, session.cube);
  if (now < atStart) return `By my way it was ${turnsOf(atStart)} at the start, and now only ${now} ${now === 1 ? 'is' : 'are'} left.`;
  return `You made ${turnsOf(turns)}, and you were right in the middle of something.`;
}
