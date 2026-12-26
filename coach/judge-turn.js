// When she leaves Zib's path and asks why, this says what her own turns did.
// It only says things that can be counted, and it never calls her way a mistake.

import { invertMoves } from '../engine/move.js';
import { countTurns } from '../lessons/find-plan.js';
import { ALL_JOINED } from '../solver/method-4x4.js';
import { methodFor } from '../solver/methods.js';
import { countOf } from './words.js';

const distance = (cube) => methodFor(cube.size).findShort(cube).split(' ').filter(Boolean).length;

export function judgeAstray({ session, path, goal, getNames }) {
  const after = session.cube;
  const before = after.clone().turnAll(invertMoves(path.astray));
  if (goal.hints === 'words') return judgeWords(...[before, after].map((cube) => countTurns(goal.plan(cube, getNames()), cube.size)));
  if (goal.hints === 'shortest') return judgeDistance(distance(before), distance(after));
  const { countFitting, fitting } = methodFor(after.size);
  const judge = { corners: judgeCorners, pieces: judgePieces, joined: judgeJoined }[fitting];
  return judge(countFitting(before), countFitting(after));
}

function judgeDistance(before, after) {
  if (after < before) return `Your way works too! The cube is ${countOf(after, 'turn')} from home.`;
  if (after === before) return `The cube is still ${countOf(after, 'turn')} from home, just like before.`;
  return `Before, the cube was ${countOf(before, 'turn')} from home. Now it is ${after}.`;
}

/** Words can be built in many ways, so we compare how much is left by Zib's way. */
function judgeWords(before, after) {
  if (after < before) return `Your way works too! By my way there ${after === 1 ? 'is 1 turn' : `are ${after} turns`} left now.`;
  if (after === before) return `By my way there ${after === 1 ? 'is' : 'are'} still ${countOf(after, 'turn')} left, just like before.`;
  return `Before, my way had ${countOf(before, 'turn')} left. Now it has ${after}.`;
}

function judgeCorners(before, after) {
  if (after < before) return `Before, ${before} {white} corners were together. Now it is ${after}.`;
  if (after > before) return `Your turn brought more {white} corners together: ${after}.`;
  return 'Your turn kept the {white} corners together, so your way can work too. Here is another way.';
}

/** On the 4x4 pieces join up first: whole centres and pairs of twins. After that it is like a 3x3. */
function judgeJoined(before, after) {
  if (before >= ALL_JOINED && after >= ALL_JOINED) return judgePieces(before - ALL_JOINED, after - ALL_JOINED);
  const [then, now] = [before, after].map((count) => Math.min(count, ALL_JOINED));
  if (now < then) return `Before, ${countOf(then, 'piece was', 'pieces were')} joined up in whole centres and pairs. Now it is ${now}.`;
  if (now > then) return `Your turn joined up more pieces. Now it is ${now}.`;
  return 'Your turn kept every whole centre and every pair, so your way can work too. Here is another way.';
}

/** On the 3x3 a piece is home when all its colours match the centres. */
function judgePieces(before, after) {
  if (after < before) return `Before, ${countOf(before, 'piece was', 'pieces were')} home. Now it is ${after}.`;
  if (after > before) return `Your turn brought more pieces home. Now it is ${after}.`;
  const start = after === 0 ? 'No piece was home yet' : `Your turn kept ${countOf(after, 'piece')} home`;
  return `${start}, so your way can work too. Here is another way.`;
}
