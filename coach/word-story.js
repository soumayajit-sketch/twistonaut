// Looks back at a game on the Word Cube. A stage ends each time she finds a
// word or a sentence. A story is one single stage.

import { countTurns } from '../lessons/find-plan.js';
import { nameOfLine } from '../words/word-hints.js';
import { WordTask } from '../words/word-task.js';
import { MANY_MORE, findPlainSlips, finishMoment } from './moments.js';
import { START_VIEW } from './recording.js';
import { describeStage } from './stages.js';

/** The stages, each with `what` she found and `title` for the timeline. */
export function findWordStages(story, words) {
  const { steps, recording } = story;
  const task = new WordTask(words);
  const all = task.lines.map((_, i) => i);
  const groups = []; // { to, numbers }: one turn can finish two words at once.
  recording.events.forEach(({ kind, line }, event) => {
    if (kind !== 'found' || task.isStory || groups.some(({ numbers }) => numbers.includes(line))) return;
    const to = steps.filter((step) => step.event <= event).length;
    if (groups.at(-1)?.to === to) groups.at(-1).numbers.push(line);
    else groups.push({ to, numbers: [line], isDone: true });
  });
  // Words that were waiting on another side need no turns. They belong to the next find.
  if (groups.length > 1 && groups[0].to === 0) groups[1].numbers.unshift(...groups.shift().numbers);
  const missing = all.filter((i) => !groups.some(({ numbers }) => numbers.includes(i)));
  if (missing.length > 0) groups.push({ to: steps.length, numbers: missing, isDone: task.isStory && task.isDone });
  let from = 0;
  return groups.map(({ to, numbers, isDone }, i) => {
    const plan = planFor(story, task, numbers, from);
    const names = numbers.map((number) => nameOfLine(task, number));
    const what = isDone && !task.isStory ? names.join(' and ') : task.isStory ? 'the story' : 'the next words';
    const stage = describeStage(story, { name: `line-${i}`, what, title: capital(what), part: null, from, to, isDone, numbers }, countTurns(plan, story.size));
    from = to;
    return stage;
  });
}

const capital = (text) => text.replace(/^the /, '').replace(/^\p{Ll}/u, (letter) => letter.toUpperCase());

/** Zib's way to some of the lines, as if she had found all the others already. */
function planFor({ states }, task, numbers, from) {
  const only = new WordTask({ ...task, found: task.lines.map((_, i) => !numbers.includes(i)) });
  const cube = states[from];
  return only.look(cube, START_VIEW) && only.isDone ? [] : only.goal.plan(cube, START_VIEW);
}

/** The moments that cost her turns: { slips, others }. */
export function findWordMoments(story, stages, words) {
  const crossesStages = ({ from, to }) => stages.some((stage) => stage.to > from && stage.to < to);
  const slips = findPlainSlips(story, stages, (moment) => !crossesStages(moment));
  const others = stages.filter(({ isDone, zibTurns, turns, plan }) => (
    isDone && zibTurns === 0 && turns - plan >= Math.max(MANY_MORE.turns, plan * MANY_MORE.share)))
    .map(({ name, numbers, from, to }) => {
      const better = planFor(story, new WordTask(words), numbers, from).flatMap(({ moves }) => moves);
      return finishMoment(story, stages, { kind: 'anotherWay', stage: name, from, to, better });
    });
  return { slips, others };
}

/** How many turns Zib's way takes for everything, from the beginning. */
export function planAllWords({ states, size }, words) {
  return countTurns(new WordTask({ ...words, found: [] }).goal.plan(states[0], START_VIEW), size);
}
