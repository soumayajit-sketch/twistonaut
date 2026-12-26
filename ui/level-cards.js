// The card before a level (what to do) and the card after it (how it went).

import { openCard } from './cards.js';
import { showGuide } from './guide.js';
import { turnsToText } from './home-screen.js';
import { createStars } from './stars.js';

const find = (id) => document.getElementById(id);

/** Gives 'carryOn', 'lesson', 'write', 'together', 'alone', 'easy', 'challenge' or ''. */
export function openLevelCard({ level, words, record, wantsEasier, isUnderWay, isReal, onReal }) {
  const isNew = record.stars === 0;
  find('level-title').textContent = `Level ${level.number}: ${words(level.title)}`;
  find('level-goal').textContent = `${words(level.goal)}.`;
  find('level-stars').replaceChildren(createStars(record.stars));
  find('star-rules').hidden = !level.makePuzzle;
  find('real-box').hidden = !level.canBeReal;
  find('real-stickers').checked = isReal;
  find('real-stickers').onchange = (event) => onReal(event.target.checked);
  const canPlay = Boolean(level.makePuzzle);
  setAnswers('level-buttons', [
    isUnderWay && ['carryOn', 'Carry on'],
    isNew && ['lesson', 'Start'],
    level.isWriter && ['write', isNew ? 'Skip the lesson' : 'Write'],
    canPlay && ['alone', isNew ? 'Skip the lesson' : 'Play'],
    canPlay && wantsEasier && ['easy', 'Easier practice'],
    canPlay && record.stars >= 2 && !level.isBoss && ['challenge', record.hasChallenge ? 'Challenge again' : 'Harder challenge'],
    !isNew && ['lesson', 'Lesson again'],
    canPlay && ['together', 'Play along with Zib'],
    ['', 'Not now'],
  ]);
  return openCard('level-card');
}

/**
 * Gives 'next', 'again', 'easy', 'challenge', 'real', 'review', 'practice',
 * 'stay', 'notebook' or 'map'. `drawScore` puts the scorecard in a box.
 */
export function openDoneCard({ run, level, stars, hasNext, wantsEasier, showTime, drawScore, drawNews }) {
  const isPractice = run?.difficulty === 'easy';
  const isDone = stars > 0;
  fillDoneCard({
    title: isPractice ? 'Practice done!' : isDone ? 'Level done!' : 'The cube is home!',
    stars: isPractice ? null : stars,
    message: !isDone ? 'zibDidIt' : isPractice ? 'practiceDone' : 'levelDone',
    numbers: run ? `${turnsToText(run.puzzle.solvedTurns)}${showTime}` : '',
    tip: run && !isPractice ? describeNextStar(run, stars) : '',
    answers: [
      isPractice && ['real', 'Play the real one'],
      !isPractice && isDone && hasNext && ['next', level.isBoss ? 'Next world' : 'Next level'],
      level.isWriter && ['stay', 'Keep writing'],
      level.isWriter && ['notebook', 'See my notebook'],
      run && ['again', 'Try again'],
      run && ['review', 'Look back at my turns'],
      wantsEasier && !isPractice && ['easy', 'Easier practice'],
      run && !isPractice && stars === 3 && !level.isBoss && !level.isMine && run.difficulty !== 'challenge' && ['challenge', 'Harder challenge'],
      ['map', level.isMine ? "Builder's Lab" : 'Map'],
    ],
  });
  drawNews(find('done-news'));
  drawScore?.(find('done-score'));
  return openCard('done-card');
}

/** The parts that every "done" card has. `stars` is null for a card without them. */
export function fillDoneCard({ title, stars, message, numbers, tip, answers }) {
  find('done-title').textContent = title;
  find('done-stars').replaceChildren(...(stars === null ? [] : [createStars(stars)]));
  showGuide(find('done-guide'), message);
  find('done-numbers').textContent = numbers;
  find('done-tip').textContent = tip;
  find('done-score').replaceChildren();
  setAnswers('done-buttons', answers);
}

function describeNextStar({ target }, stars) {
  if (stars === 3) return `No arrows, and inside the target of ${target}. You really know this one!`;
  return `For three stars: no arrows, and ${target} turns or fewer.`;
}

/** Fills a card with buttons. The first one is the main one. */
export function setAnswers(id, answers) {
  find(id).replaceChildren(...answers.filter(Boolean).map(([value, text], i) => {
    const button = document.createElement('button');
    button.value = value;
    button.textContent = text;
    button.classList.toggle('main', i === 0);
    button.autofocus = i === 0;
    return button;
  }));
}
