// Everything on the card after a game, as plain facts. The words come from
// words.js and the drawing from ui/scorecard-view.js.

import { findLevel } from '../lessons/worlds.js';
import { methodFor } from '../solver/methods.js';
import { compareWithBefore, familyOf } from './compare.js';
import { LEVELS, SKILLS, SKILL_PARTS, findLevels } from './skill-rules.js';
import { actionFor, evidenceFor } from './words.js';

const CAN_DO_FROM = 2; // Confident
const MOST_CAN_DO = 3;
const MOST_TO_IMPROVE = 2;
const IMPROVE_BELOW = 75; // points

/** `games` are all her games, this one too, oldest first. */
export function makeScorecard(analysis, game, games) {
  const family = games.filter((other) => familyOf(other) === familyOf(game));
  const levels = findLevels(family);
  const before = findLevels(family.filter(({ id }) => id !== game.id));
  const used = Object.entries(game.skills).map(([skill, { points, level }]) => ({
    skill, points, level, name: SKILLS[skill], evidence: evidenceFor(skill, analysis, game),
  }));
  const best = [...used].sort((a, b) => b.points - a.points);
  const improve = findImprovements(best, analysis);
  return {
    canDo: best.filter(({ level }) => level >= CAN_DO_FROM).slice(0, MOST_CAN_DO),
    improve,
    levels: used.map(({ skill, name }) => ({
      skill, name, level: LEVELS[levels[skill]], number: levels[skill], isUp: before[skill] !== undefined && levels[skill] > before[skill],
    })),
    change: compareWithBefore(game, games),
    nextStep: findNextStep(improve[0]?.skill, levels, analysis, game),
  };
}

const RACING = ['speed', 'underTime'];

/** At most two, the weakest first. Speed and time come last, because understanding comes before racing. */
function findImprovements(best, analysis) {
  const weak = best.filter(({ points }) => points < IMPROVE_BELOW).reverse();
  const isRacing = ({ skill }) => RACING.includes(skill);
  const order = [...weak.filter((each) => !isRacing(each)), ...weak.filter(isRacing)];
  const tips = order.map((each) => ({ ...each, action: actionFor(each.skill, analysis) }));
  // Two skills can lead to the same tip. Once is enough.
  return tips.filter(({ action }, i) => tips.findIndex((tip) => tip.action === action) === i).slice(0, MOST_TO_IMPROVE);
}

/** The practice for one skill: { level, difficulty }, or null for "play this kind again". */
export function practiceFor(skill, level, analysis = null) {
  if (analysis?.words) return practiceForWords(skill, level, analysis);
  if (analysis?.size > 2) return practiceForStage(skill, level, analysis);
  const isNew = level === 0;
  const hardStage = findHardStage(analysis)?.name;
  return {
    firstLayer: [['spark-5', 'easy'], ['spark-6', 'normal'], ['spark-7', 'normal']][Math.min(level, 2)],
    lastLayer: [hardStage === 'last' ? 'spark-9' : 'spark-8', isNew ? 'easy' : 'normal'],
    sequences: [{ white: 'spark-5', last: 'spark-9' }[hardStage] ?? 'spark-8', isNew ? 'easy' : 'normal'],
    savingMoves: isNew ? ['spark-3', 'normal'] : ['spark-4', level >= 3 ? 'challenge' : 'normal'],
  }[skill] ?? null;
}

const LEVEL_OF_STAGE = {
  3: {
    petals: 'explorer-2', daisy: 'explorer-2', cross: 'explorer-3', corners: 'explorer-4', middle: 'explorer-5',
    yellowCross: 'explorer-6', yellowFace: 'explorer-7', lastCorners: 'explorer-8', lastEdges: 'explorer-9',
  },
  // The end is like a 3x3, except for the edge that can be upside down.
  4: {
    whiteCentre: 'master-2', yellowCentre: 'master-3', centres: 'master-4', twins: 'master-5', lastTwins: 'master-6',
    daisy: 'master-7', cross: 'master-7', corners: 'master-7', middle: 'master-7',
    yellowCross: 'master-8', yellowFace: 'master-7', lastCorners: 'master-7', lastEdges: 'master-9',
  },
};
const LEVEL_OF_PART = {
  3: { firstLayer: 'explorer-4', middleLayer: 'explorer-5', lastLayer: 'explorer-6' },
  4: { centres: 'master-2', pairs: 'master-5', firstLayer: 'master-7', middleLayer: 'master-7', lastLayer: 'master-7' },
};

/** On the 3x3 and 4x4 each stage has its own level, so we send her to the one that was hardest. */
function practiceForStage(skill, level, analysis) {
  const { size } = analysis;
  const isWhole = skill === 'savingMoves' || skill === 'sequences';
  const usual = LEVEL_OF_PART[size][isWhole ? 'lastLayer' : skill];
  if (!usual) return null;
  const hard = findHardStage(analysis, isWhole ? null : SKILL_PARTS[skill]);
  return [LEVEL_OF_STAGE[size][hard?.name] ?? usual, level === 0 ? 'easy' : 'normal'];
}

/** Words grow step by step: one word, a few words, a sentence, a story. */
function practiceForWords(skill, level, analysis) {
  if (skill === 'words' && analysis.size === 4) return [level < 2 ? 'words-6' : 'words-7', level === 0 ? 'easy' : 'normal'];
  if (skill === 'words') return [['words-1', 'easy'], ['words-2', 'normal'], ['words-3', 'normal'], ['words-4', 'normal']][Math.min(level, 3)];
  if (skill === 'savingMoves') return [analysis.level, level === 0 ? 'easy' : 'normal'];
  return null;
}

/** The stage where help or extra turns were needed the most. */
function findHardStage(analysis, onlyPart = null) {
  if (!analysis) return null;
  const effort = ({ turns, plan, arrows, zibTurns }) => (turns - plan) + arrows * 5 + zibTurns * 3;
  const stages = analysis.stages.filter(({ plan, part }) => plan !== null && (!onlyPart || part === onlyPart));
  return stages.length > 0 ? stages.reduce((hard, stage) => (effort(stage) > effort(hard) ? stage : hard)) : null;
}

function findNextStep(skill, levels, analysis, game) {
  // A daily puzzle or a level of her own is often over in a few turns, so it cannot say what to practise.
  const level = findLevel(game.level);
  if (!skill || !methodFor(game.size) || level?.isDaily || level?.isMine) return { skill: null, practice: null };
  const practice = practiceFor(skill, levels[skill], analysis);
  return { skill, practice: practice && { level: practice[0], difficulty: practice[1] } };
}

/** The stage that came closest to Zib's way, if there is more than one to choose from. */
export function findStrongestStage({ stages }) {
  const own = stages.filter(({ zibTurns, turns, plan, isDone }) => isDone && plan > 0 && turns > 0 && zibTurns <= turns / 2);
  const share = ({ turns, plan, arrows }) => turns / plan + arrows * 0.5;
  return own.length > 1 ? own.reduce((best, stage) => (share(stage) < share(best) ? stage : best)) : null;
}
