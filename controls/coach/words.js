// What Zib says when looking back at a game. Every sentence is filled with
// numbers from her own turns. We never use "wrong", "fail" or "bad".
//
// {white} and {yellow} become the colours of the theme, or of the side she
// chose to build first.

import { timeToText } from '../engine/stopwatch.js';
import { SEQUENCES } from '../solver/sequences.js';
import { isInTime } from '../challenge/limits.js';
import { SKILL_PARTS } from './skill-rules.js';

export const countOf = (number, one, many = `${one}s`) => `${number} ${number === 1 ? one : many}`;
export const turnsOf = (number) => countOf(number, 'turn');

const STAGE_DONE = {
  whiteCentre: 'the {white} centre',
  yellowCentre: 'the {yellow} centre',
  centres: 'the last four centres',
  twins: 'ten pairs of twins',
  lastTwins: 'the last twins',
  white: 'the {white} layer',
  yellow: 'the {yellow} top',
  last: 'the last corners',
  petals: 'the daisy',
  daisy: 'the daisy',
  cross: 'the {white} cross',
  corners: 'the {white} corners',
  middle: 'the middle layer',
  yellowCross: 'the {yellow} cross',
  yellowFace: 'the {yellow} face',
  lastCorners: 'the last corners',
  lastEdges: 'the last edges',
  whole: 'the whole puzzle',
};
const PART_DONE = { centres: 'all the centres', pairs: 'all the pairs', first: 'the {white} layer', middle: 'the middle layer', last: 'the last layer' };
const SEQUENCE_NAMES = {
  lift: 'the lift',
  bigLift: 'the big lift',
  handshake: 'the handshake',
  flipFlop: 'the flip-flop',
  pancake: 'the pancake',
  teleport: 'the teleport',
  twist: "Zib's twist",
  sunny: 'the sunny sequence',
  swap: 'the swap sequence',
  slideRight: 'the right slide',
  slideLeft: 'the left slide',
  sandwich: 'the sandwich',
  carousel: 'the carousel',
};
const WORTH_PRAISE = ['pancake', 'teleport', 'flipFlop', 'handshake', 'carousel', 'swap', 'sunny', 'sandwich', 'slideRight', 'slideLeft'];
const FIRST_LOOK = {
  pancake: 'Before the pancake, turn the top until the upside-down edge is at the front.',
  teleport: 'Before the teleport, hold the cube so that one of the two edges is at the front and the other at the back.',
  sunny: 'Before the sunny sequence, turn the top until the right corner is at the front left.',
  swap: 'Before the swap sequence, find the headlights and put them at the back.',
  sandwich: 'Before the sandwich, turn the top until a line lies from left to right, or a hook is at the back left.',
  carousel: 'Before the carousel, find the edge that is home and hold it at the back.',
};

// ---- One stage ----

/** "the {white} cross", or "the word SUN" on the Word Cube. */
export const stageName = ({ name, what }) => what ?? STAGE_DONE[name];

/** True things that went well in one stage, the best one first. */
export function praiseStage(stage, { sequences, slips, canHint }) {
  const own = sequences.filter(({ from, isWhole, isHelped }) => isWhole && !isHelped && from >= stage.from && from < stage.to);
  const isAlone = stage.zibTurns === 0;
  const name = stageName(stage);
  return [
    isAlone && stage.plan !== null && stage.turns <= stage.plan && `You finished ${name} in ${turnsOf(stage.turns)}. That is as good as my own way!`,
    ...WORTH_PRAISE.map((sequence) => own.some((each) => each.name === sequence) && `You did ${SEQUENCE_NAMES[sequence]} without an arrow.`),
    canHint && isAlone && stage.arrows === 0 && `You finished ${name} without an arrow, in ${turnsOf(stage.turns)}.`,
    isAlone && stage.turns >= 6 && slips.every((slip) => slip.stage !== stage.name) && `No turn went round in a circle. You finished ${name} in ${turnsOf(stage.turns)}.`,
    `You finished ${name} in ${turnsOf(stage.turns)}.`,
  ].filter(Boolean);
}

// ---- One moment ----

const APART = {
  twins: 'The centres came apart', lastTwins: 'The centres came apart', daisy: 'A pair or a centre came apart', cross: 'A pair or a centre came apart',
  yellow: 'The {white} layer came apart', last: 'The {white} layer came apart', corners: 'The {white} cross came apart', middle: 'The {white} layer came apart',
};

/** { title, text, better } for a moment. `better` is the name of its button, or null if there is nothing to play. */
export function describeMoment({ kind, stage, turns, saved, sequence, away }) {
  const shorter = turns - saved;
  const another = `Another way, ${turnsOf(shorter)}`;
  return {
    undone: { title: 'There and back', text: 'These two turns undo each other, so you could leave them both out.', better: null },
    circle: { title: 'Round in a circle', text: `After these ${turnsOf(turns)} the cube looked just like before. You could leave them all out.`, better: null },
    threeForOne: { title: 'Three turns or one?', text: 'Three quarter turns one way end in the same place as one quarter turn the other way.', better: 'The one turn' },
    otherSide: {
      title: 'Another starting side',
      text: `You did ${SEQUENCE_NAMES[sequence]}, but from another side. It took ${turnsOf(turns)} to finish from there. ${FIRST_LOOK[sequence]}`,
      better: another,
    },
    apart: { title: APART[stage] ?? 'The finished layers came apart', text: `It took ${turnsOf(away)} to bring everything back together. A whole sequence always brings it back sooner.`, better: another },
    anotherWay: { title: 'Here is another way', text: `Your way works too. It took ${turnsOf(turns)} here, and this way takes ${shorter}.`, better: another },
  }[kind];
}

/** One thing to try next time, taken from a moment. */
export function adviceFrom({ kind, sequence }) {
  return {
    undone: 'Look for the next piece before you turn, so you do not have to turn back.',
    circle: 'If the cube looks the same again, stop and choose another piece to follow.',
    threeForOne: 'One turn the other way does the job of three turns.',
    otherSide: FIRST_LOOK[sequence],
    apart: 'Finish the whole sequence, even if the cube looks messy in the middle.',
    anotherWay: 'Watch the other way in your review, and look for the first turn that is different.',
  }[kind];
}

export function describeThinking(milliseconds) {
  return `You stopped to think here for ${timeToText(milliseconds)}. Good puzzlers do that.`;
}

// ---- One skill ----

const sumOf = (stages, key) => stages.reduce((sum, stage) => sum + stage[key], 0);
const compared = (turns, plan) => (turns <= plan ? 'That is as good as my own way!' : `My way takes about ${plan}.`);

/** What shows this skill in this game. Every number comes from the recording. */
export function evidenceFor(skill, analysis, game) {
  const { stages, sequences, plan, words } = analysis;
  const { help, turns, milliseconds } = game;
  const own = sequences.filter(({ isWhole, isHelped }) => isWhole && !isHelped);
  const ofPart = () => {
    const mine = stages.filter(({ part }) => part === SKILL_PARTS[skill]);
    const what = mine.length === 1 ? stageName(mine[0]) : PART_DONE[SKILL_PARTS[skill]];
    return `You finished ${what} in ${turnsOf(sumOf(mine, 'turns'))}. ${compared(sumOf(mine, 'turns'), sumOf(mine, 'plan'))}`;
  };
  const askedFor = [
    help.question && countOf(help.question, 'question'), help.piece && countOf(help.piece, 'glowing piece'),
    help.arrow && countOf(help.arrow, 'arrow'), help.move && `${turnsOf(help.move)} by me`,
  ].filter(Boolean);
  return {
    centres: ofPart,
    pairs: ofPart,
    firstLayer: ofPart,
    middleLayer: ofPart,
    lastLayer: ofPart,
    words: () => `You ${words.kind === 'story' ? `built a story of ${words.lines.length} sentences` : words.lines.length > 1 ? `found all ${words.lines.length} words` : `built ${stageName(stages[0])}`} in ${turnsOf(turns)}. ${compared(turns, plan)}`,
    sequences: () => (own.length > 0
      ? `You did ${countOf(own.length, 'whole sequence')} without an arrow.`
      : 'You started a sequence, and stopped before the end.'),
    savingMoves: () => `You used ${turnsOf(turns)}. ${compared(turns, plan)}`,
    noHints: () => {
      if (help.watch > 0) return 'You watched the way first, and then did it yourself.';
      return askedFor.length === 0 ? 'You did it without a single hint.' : `You asked for ${askedFor.join(', ')}.`;
    },
    speed: () => `One turn took you about ${(milliseconds / turns / 1000).toFixed(1)} seconds.`,
    underTime: () => (isInTime(game)
      ? `You needed ${timeToText(milliseconds)} of ${timeToText(game.test.limit)}.`
      : `You kept going after ${timeToText(game.test.limit)}, and finished it.`),
  }[skill]();
}

/** One clear thing to do for a skill, using what happened in this game. */
export function actionFor(skill, { slips, sequences, stages, words }) {
  const partOf = (name) => stages.find((stage) => stage.name === name)?.part;
  const tricky = sequences.find(({ isWhole, isHelped }) => !isWhole || isHelped);
  const general = {
    centres: () => 'Look for two pieces of one colour that are next to each other already, and lift them together.',
    pairs: () => 'Before each handshake, check that one twin is high at the left and the other one low at the right.',
    firstLayer: () => 'First look for a {white} corner that is already in the top layer. Those are the quick ones.',
    middleLayer: () => 'Look for an edge on top without {yellow}, and match its side colour with a centre first.',
    lastLayer: () => 'Look at the top before you start each sequence, and turn it to the right starting place.',
    words: () => (words.kind === 'story'
      ? 'Begin with the box that two sentences share. It fits two places at once.'
      : `Say the ${words.carries === 'letter' ? 'word' : 'sentence'} out loud, and look around the whole cube for its boxes before you turn.`),
    sequences: () => (tricky
      ? `Say the turns out loud while you do them: ${SEQUENCES[tricky.name]}`
      : 'Turn slowly and do each sequence to the very end.'),
    savingMoves: () => 'Think of two turns before you do the first one.',
    noHints: () => 'Next time, read only the question, and then look for the piece yourself.',
    speed: () => 'While your hands finish a turn, let your eyes look for the next piece.',
    underTime: () => 'Use the quiet looking time to plan your first two turns, before the clock starts.',
  }[skill];
  const slip = skill === 'savingMoves' ? slips[0] : slips.find(({ stage }) => SKILL_PARTS[skill] && partOf(stage) === SKILL_PARTS[skill]);
  return slip ? adviceFrom(slip) : general();
}

// ---- Her change ----

export function describeChange({ name, now, average, change }) {
  const say = (value) => (name === 'turns' ? turnsOf(Math.round(value)) : timeToText(value));
  const less = name === 'turns' ? 'fewer' : 'faster';
  const more = name === 'turns' ? 'more' : 'slower';
  const ending = { up: `That is ${less} than usual!`, steady: 'That is steady.', down: `That is ${more} than usual. Every cube is different.` }[change];
  return `${say(now)} now, and ${say(average)} on average before. ${ending}`;
}
