// Draws the scorecard after a game. The facts come from coach/scorecard.js.

import { SKILLS_IN_SENTENCES } from '../coach/skill-rules.js';
import { countOf, describeChange, turnsOf } from '../coach/words.js';
import { findLevel, placeOfLevel } from '../lessons/worlds.js';
import { make, makeButton } from './make.js';

/** `onPractice` and `onAgain` are for the button of the next step. */
export function drawScorecard(box, { game, card, words, onPractice, onAgain }) {
  const { canDo, improve, levels, change, nextStep } = card;
  box.replaceChildren(
    section('What you can do now', make('ul', 'facts', ...canDoLines(canDo, game).map((text) => make('li', 'can', words(text))))),
    improve.length > 0 ? section('Try this next time', make('ul', 'facts', ...improve.map(({ name, action }) => (
      make('li', 'try', make('b', '', `${name}: `), words(action)))))) : '',
    levels.length > 0 ? section('Your levels', make('ul', 'skill-levels', ...levels.map(drawLevel))) : '',
    section('Your change', ...describeChanges(change, words)),
    drawNextStep(nextStep, { words, onPractice, onAgain }),
  );
}

function drawNextStep({ skill, practice }, { words, onPractice, onAgain }) {
  if (!practice) {
    return section('Next step', make('p', '', 'Do one more like this, to make it stick.'), makeButton({ icon: 'again', text: 'One more', onClick: onAgain }));
  }
  return section('Next step', make('p', '', `Practise ${SKILLS_IN_SENTENCES[skill]}:`), makeButton({
    icon: 'play', text: nameOfPractice(practice, words), onClick: onPractice,
  }));
}

function section(title, ...parts) {
  return make('section', '', make('h3', '', title), ...parts);
}

/** There is always something true to say. */
function canDoLines(canDo, { help, turns }) {
  if (canDo.length > 0) return canDo.map(({ evidence }) => evidence);
  if (help.move > turns / 2) return ['You followed the whole way with me, to the very last turn.'];
  return [`You kept going until it was done, for ${turnsOf(turns)}.`];
}

function drawLevel({ name, level, number, isUp }) {
  return make('li', '', make('span', 'skill', name), drawDots(number), make('b', '', level), isUp ? make('span', 'up', 'One step up!') : null);
}

/** Five dots, filled up to her level. The word next to them says the same. */
export function drawDots(number) {
  const dots = make('span', 'dots', ...[0, 1, 2, 3, 4].map((i) => make('i', i <= number ? 'on' : '')));
  dots.setAttribute('aria-hidden', 'true');
  return dots;
}

export function describeChanges({ games, changes }, words) {
  if (changes.length > 0) return changes.map((change) => make('p', `change ${change.change}`, words(describeChange(change))));
  const before = games === 0 ? 'This is your first game of this kind.' : `You have ${countOf(games, 'earlier game')} of this kind.`;
  return [make('p', '', `Still getting to know your style. ${before} After three I can show your change.`)];
}

export function nameOfPractice({ level: id, difficulty }, words) {
  const extra = { easy: ', easier practice', normal: '', challenge: ', harder challenge' }[difficulty];
  return `${nameOfLevel(findLevel(id), words)}${extra}`;
}

/** "World 2, level 3: The white cross" */
export function nameOfLevel(level, words) {
  return `${placeOfLevel(level)}: ${words(level.title)}`;
}
