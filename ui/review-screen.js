// Looks back at one game: a timeline she can drag, the stages, and the moments
// that cost the most turns, each with her way and another way to watch.

import { readTimeline } from '../coach/story.js';
import { findStrongestStage } from '../coach/scorecard.js';
import { describeMoment, describeThinking, praiseStage, stageName, turnsOf } from '../coach/words.js';
import { toSeenMove } from '../controls/view-names.js';
import { moveToText } from '../engine/notation.js';
import { timeToText } from '../engine/stopwatch.js';
import { STAGE_WORDS } from '../lessons/words.js';
import { fillButton } from './icons.js';
import { make, makeButton } from './make.js';
import { Playback } from './playback.js';
import { describeChanges, nameOfPractice } from './scorecard-view.js';

const MOST_MOMENTS = 3;
const MOST_LETTERS = 24; // Moves written out before we stop with "and so on".
const find = (id) => document.getElementById(id);

/** While a review is open, this is the game's activity. It puts her own cube back at the end. */
export class Review {
  /** `report` is { game, analysis, card }. `title` names the game. */
  constructor({ table, session, report, title, words, onBack, onPractice }) {
    Object.assign(this, { table, session, report, title, words, onBack, onPractice });
    this.isShow = true;
    const { cube, steps } = readTimeline(report.analysis);
    this.timeline = { cube, steps, moves: steps.map(({ move }) => move) };
  }

  begin() {
    const { spin } = this.table.picture;
    this.returnView = spin.rememberView();
    spin.goHome();
    this.table.picture.showTip();
    this.setUpControls();
    this.drawPanel();
    this.showWholeGame();
  }

  // ---- The player under the cube ----

  setUpControls() {
    fillButton(find('review-back'), 'close', 'Close');
    find('review-back').onclick = () => this.onBack();
    find('review-title').textContent = this.title;
    find('clip-place').oninput = (event) => this.playback.jumpTo(Number(event.target.value));
    find('clip-speed').oninput = (event) => this.playback.useSpeed(Number(event.target.value));
    const step = (action) => () => { this.playback.pause(); this.playback[action](); };
    this.buttons = {
      back: makeButton({ icon: 'backward', text: 'Back', onClick: step('back') }),
      play: makeButton({ icon: 'play', text: 'Play', isMain: true, onClick: () => this.playback.togglePlay() }),
      forward: makeButton({ icon: 'forward', text: 'Step', onClick: step('forward') }),
      whole: makeButton({ icon: 'again', text: 'Whole game', onClick: () => this.showWholeGame() }),
    };
    find('clip-buttons').replaceChildren(...Object.values(this.buttons));
  }

  /** `clip` is { title, cube, moves, isWhole }. */
  showClip(clip, place = 0) {
    this.playback?.pause();
    this.clip = clip;
    this.playback = new Playback({ table: this.table, cube: clip.cube, moves: clip.moves, onChange: () => this.show() });
    this.playback.jumpTo(place);
    this.playback.useSpeed(this.playback.speed);
    find('clip-speed').value = this.playback.speed;
    find('clip-place').max = clip.moves.length;
    this.buttons.whole.hidden = clip.isWhole;
    find('clip-stages').hidden = !clip.isWhole;
    find('clip-marks').hidden = !clip.isWhole;
    this.show();
  }

  showWholeGame(place = 0) {
    const { cube, moves } = this.timeline;
    this.showClip({ title: 'Your whole game', cube, moves, isWhole: true }, place);
  }

  play(clip) {
    this.showClip(clip);
    this.playback.togglePlay();
    find('review-screen').scrollTo({ top: 0, behavior: 'smooth' });
  }

  show() {
    if (this.isClosed) return;
    const { index, isPlaying, isAtEnd, moves } = this.playback;
    const step = this.clip.isWhole ? this.timeline.steps[index - 1] : null;
    this.shownName = this.nameOf(moves[index - 1]);
    const what = { undo: 'Undo ', redo: 'Redo ', zib: 'Zib: ' }[step?.kind] ?? '';
    find('clip-title').textContent = this.clip.title;
    find('clip-move').textContent = step?.isRoll ? 'You looked from another side' : index > 0 ? what + this.shownName : 'The start';
    const time = step && this.report.analysis.recording.hasTimes && this.report.game.showsTime ? `, ${timeToText(step.at)}` : '';
    find('clip-count').textContent = `${index} of ${moves.length}${time}`;
    find('clip-place').value = index;
    find('clip-place').setAttribute('aria-valuetext', `${find('clip-move').textContent}, ${index} of ${moves.length}`);
    fillButton(this.buttons.play, isPlaying ? 'pause' : 'play', isPlaying ? 'Pause' : 'Play');
    this.buttons.back.disabled = index === 0;
    this.buttons.forward.disabled = isAtEnd;
  }

  nameOf(move) {
    return move ? moveToText(toSeenMove(move, this.table.names()), this.report.game.size) : '';
  }

  /** The letters follow what she sees, so they change when she rolls the cube. */
  looked() {
    if (this.nameOf(this.playback.moves[this.playback.index - 1]) !== this.shownName) this.show();
  }

  turned(change) {
    this.playback.turned(change);
  }

  pause() {
    this.playback?.pause();
  }

  togglePlay() {
    this.playback.togglePlay();
  }

  // ---- The timeline ----

  /** Which place on the timeline comes right after an event of the recording. */
  placeAfter(event) {
    return this.timeline.steps.filter((step) => step.event <= event).length;
  }

  placeOf(stepNumber) {
    const step = this.report.analysis.steps[stepNumber - 1];
    return step ? this.placeAfter(step.event) : 0;
  }

  drawTimeline(moments) {
    const { stages, thinking } = this.report.analysis;
    const all = this.timeline.steps.length;
    find('clip-stages').replaceChildren(...stages.map((stage) => {
      const [from, to] = [this.placeOf(stage.from), this.placeOf(stage.to)];
      const part = make('span', `part-${stage.part ?? 'whole'}`);
      part.style.flexGrow = to - from;
      part.title = this.words(stage.title ?? STAGE_WORDS[stage.name]);
      return part;
    }));
    const mark = (place, className, text) => {
      const button = make('button', className);
      button.type = 'button';
      button.style.left = `${(place / all) * 100}%`;
      button.title = text;
      button.setAttribute('aria-label', text);
      button.addEventListener('click', () => this.playback.jumpTo(place));
      return button;
    };
    find('clip-marks').replaceChildren(
      ...moments.map((moment, i) => mark(this.placeOf(moment.from), 'mark moment', this.words(`Moment ${i + 1}: ${describeMoment(moment).title}`))),
      ...thinking.map(({ event, milliseconds }) => mark(this.placeAfter(event - 1), 'mark thinking', describeThinking(milliseconds))),
    );
  }

  // ---- The words next to the cube ----

  drawPanel() {
    const { analysis, card } = this.report;
    const moments = analysis.moments.slice(0, MOST_MOMENTS);
    this.drawTimeline(moments);
    find('review-content').replaceChildren(
      this.drawStages(),
      this.drawMoments(moments),
      ...(analysis.thinking.length > 0 ? [this.drawThinking()] : []),
      this.drawNext(),
      make('section', '', make('h3', '', 'Your change'), ...describeChanges(card.change, this.words)),
    );
    find('review-panel').scrollTop = 0;
  }

  drawStages() {
    const { analysis, game } = this.report;
    const rows = analysis.stages.map((stage) => {
      const time = stage.milliseconds !== null && game.showsTime ? `, ${timeToText(stage.milliseconds)}` : '';
      const button = makeButton({ text: '', onClick: () => this.showWholeGame(this.placeOf(stage.from)) });
      button.className = 'stage-row';
      button.append(
        make('i', `key part-${stage.part ?? 'whole'}`),
        make('span', 'words', make('b', '', this.words(stage.title ?? STAGE_WORDS[stage.name])), make('span', '', turnsOf(stage.turns) + time)),
      );
      const praise = stage.isDone ? this.words(praiseStage(stage, analysis)[0]) : 'You are in the middle of this one.';
      return make('li', '', button, make('p', '', praise));
    });
    const title = analysis.stages.length > 1 ? 'Your stages' : 'Your game';
    return make('section', '', make('h3', '', title), make('ul', 'stage-list', ...rows));
  }

  drawMoments(moments) {
    const section = make('section', '', make('h3', '', 'Moments to look at'));
    if (moments.length === 0) {
      section.append(make('p', '', 'I found no moment that cost you many turns. Nice and tidy!'));
      return section;
    }
    section.append(...moments.map((moment, i) => this.drawMoment(moment, i + 1)));
    return section;
  }

  drawMoment(moment, number) {
    const { states, steps } = this.report.analysis;
    const { title, text, better } = describeMoment(moment);
    const cube = states[moment.from];
    const mine = steps.slice(moment.from, moment.to).map(({ move }) => move);
    const watch = (name, moves) => () => this.play({ title: this.words(`${title}: ${name}`), cube, moves });
    return make('div', 'moment-card',
      make('h4', '', `${number}. ${this.words(title)}`),
      make('p', '', this.words(text)),
      this.drawWay('You', mine),
      better ? this.drawWay('Another way', moment.better) : null,
      make('div', 'answers',
        makeButton({ icon: 'play', text: 'Your turns', onClick: watch('your turns', mine) }),
        better ? makeButton({ icon: 'play', text: better, onClick: watch('another way', moment.better) }) : null));
  }

  drawWay(name, moves) {
    const { size } = this.report.game;
    const letters = moves.slice(0, MOST_LETTERS).map((move) => moveToText(move, size)).join(' ');
    return make('p', 'way', make('span', '', `${name}: `), make('b', '', letters + (moves.length > MOST_LETTERS ? ' ...' : '')));
  }

  drawThinking() {
    const { thinking } = this.report.analysis;
    return make('section', '', make('h3', '', 'Thinking spots'), ...thinking.map(({ event, milliseconds }) => {
      const go = makeButton({ icon: 'watch', text: 'Go there', onClick: () => this.showWholeGame(this.placeAfter(event - 1)) });
      return make('div', 'thinking-row', make('p', '', describeThinking(milliseconds)), go);
    }));
  }

  drawNext() {
    const { analysis, card } = this.report;
    const strongest = findStrongestStage(analysis);
    const section = make('section', '', make('h3', '', 'Your strongest part, and what is next'));
    section.append(make('p', '', this.words(strongest
      ? `Your strongest part was ${stageName(strongest)}, in ${turnsOf(strongest.turns)}.`
      : card.canDo[0]?.evidence ?? 'Every turn you make teaches your hands something.')));
    const { practice } = card.nextStep;
    if (practice) {
      section.append(makeButton({ icon: 'play', text: `Practise ${nameOfPractice(practice, this.words)}`, isMain: true, onClick: () => this.onPractice(practice) }));
    }
    return section;
  }

  /** Put her own cube back, seen from the side where she left it. */
  close() {
    if (this.isClosed) return;
    this.isClosed = true;
    this.returnView();
    this.playback.close(this.session);
  }
}
