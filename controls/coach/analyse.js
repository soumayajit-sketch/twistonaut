// Looks back at one game and collects everything the coach can say about it.

import { countTurns } from '../lessons/find-plan.js';
import { findLevel } from '../lessons/worlds.js';
import { methodFor } from '../solver/methods.js';
import { findMoments, isFromOtherSide } from './moments.js';
import { findSequences } from './sequence-finder.js';
import { findStages, planFrom, solveStage } from './stages.js';
import { followHerColour, readStory } from './story.js';
import { findWordMoments, findWordStages, planAllWords } from './word-story.js';

const THINKING = { atLeast: 8000, timesUsual: 3 }; // A long pause, compared with her own usual one.
const MOST_THINKING_SPOTS = 3;

let last = null; // { events, analysis } of one game. The scorecard asks right after the game was saved.

export function analyse(game) {
  if (last?.events !== game.events) last = { events: game.events, analysis: analyseNow(game) };
  return last.analysis;
}

function analyseNow(game) {
  if (game.words) return analyseWords(game);
  const level = findLevel(game.level);
  const method = methodFor(game.size);
  const hasStages = method !== null && (game.type === 'free' || level?.hints === 'method');
  // Levels ask for the white layer. In free play she may begin with any colour.
  const read = readStory(game);
  const story = hasStages && !level ? followHerColour(read) : { ...read, layer: 'U' };
  const stages = findStages(story, hasStages, level);
  const sequences = findSequences(story).map((each) => ({
    ...each,
    isHelped: isHelped(story, each),
    isFromOtherSide: each.isWhole && isFromOtherSide(story.states[each.from], each.names, each.name),
  }));
  const { slips, others } = findMoments(story, stages, sequences);
  return {
    ...story,
    stages,
    sequences,
    slips,
    moments: byTurnsSaved([...slips, ...others]),
    thinking: findThinkingSpots(story.recording),
    plan: findWholePlan(story, stages, hasStages),
    canHint: method !== null,
  };
}

/** On the Word Cube there are no cube stages and no sequences, but words that she found. */
function analyseWords(game) {
  const story = { ...readStory(game), layer: 'U' };
  const stages = findWordStages(story, game.words);
  const { slips, others } = findWordMoments(story, stages, game.words);
  return {
    ...story,
    stages,
    sequences: [],
    slips,
    moments: byTurnsSaved([...slips, ...others]),
    thinking: findThinkingSpots(story.recording),
    plan: planAllWords(story, game.words),
    canHint: true,
    words: game.words,
    level: game.level,
  };
}

const byTurnsSaved = (moments) => moments.sort((a, b) => b.saved - a.saved);

/** How many turns Zib's way takes from the very beginning, or null when there is no way to compare. */
function findWholePlan(story, stages, hasStages) {
  if (stages.length === 0) return null;
  if (!hasStages) return planFrom(story, 'whole', 0).turns;
  return countTurns(solveStage(story.states[0], stages.at(-1).name), story.size);
}

/** Did Zib show or make some of these turns? */
function isHelped({ steps, recording }, { from, to }) {
  const before = steps[from - 1]?.event ?? -1;
  const last = steps[to - 1].event;
  const hasArrow = recording.events.some(({ help }, i) => help === 'arrow' && i > before && i <= last);
  return hasArrow || steps.slice(from, to).some(({ by }) => by === 'zib');
}

function findThinkingSpots({ events, hasTimes }) {
  if (!hasTimes) return [];
  const gaps = events.slice(1).map(({ at }, i) => ({ event: i + 1, milliseconds: at - events[i].at }));
  const usual = gaps.map(({ milliseconds }) => milliseconds).sort((a, b) => a - b)[Math.floor(gaps.length / 2)] ?? 0;
  return gaps.filter(({ milliseconds }) => milliseconds >= Math.max(THINKING.atLeast, usual * THINKING.timesUsual))
    .sort((a, b) => b.milliseconds - a.milliseconds)
    .slice(0, MOST_THINKING_SPOTS)
    .sort((a, b) => a.event - b.event);
}
