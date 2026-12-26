// Plays the lesson of a level, one small step at a time. The words and moves
// are in lessons/world-1.js and the other worlds.

import { CubeSession } from '../engine/cube-session.js';
import { isWholeCubeTurn } from '../engine/move.js';
import { moveToText } from '../engine/notation.js';
import { findStartingMoves, lessonMoves, piecesToGlow } from '../lessons/lesson-helpers.js';
import { PathFollower } from '../lessons/path-follower.js';
import { HINT_WORDS } from '../lessons/words.js';
import { SEQUENCES } from '../solver/sequences.js';
import { pickMessage } from './guide.js';
import { WatchPlayer } from './watch-player.js';

export class LessonPlayer {
  /** `endButtons` are shown at the last step. `openSession` puts a cube on the table. */
  constructor({ table, level, endButtons, openSession, onStep = () => {} }) {
    Object.assign(this, { table, level, endButtons, openSession, onStep });
    this.starts = findStartingMoves(level.lesson, level.size);
  }

  get step() {
    return this.level.lesson[this.number];
  }

  get isShow() {
    return Boolean(this.watcher);
  }

  begin() {
    this.goTo(0);
  }

  goTo(number, isGoingBack = false) {
    this.number = number;
    const { step } = this;
    this.path = step.do ? new PathFollower(lessonMoves(step.do, this.level.size)) : null;
    this.isDone = !step.do && !step.task;
    this.isAsking = false;
    this.praise = '';
    // Tasks carry on with whatever she has just done to the cube.
    if (!step.task || isGoingBack || number === 0) this.setCube(this.starts[number]);
    this.turnsBefore = this.session.done.length;
    if (!this.table.picture.spin.isHome) this.table.picture.spin.goHome();
    this.onStep();
    if (step.task === 'tidy') this.checkTask();
    if (step.watch) this.watch();
    else this.show();
  }

  setCube(moves) {
    const wanted = new CubeSession(this.level.size, moves);
    if (this.session?.cube.equals(wanted.cube)) return;
    this.session = wanted;
    this.openSession(wanted);
  }

  watch() {
    const { watch, say } = this.step;
    this.watcher = new WatchPlayer({
      table: this.table,
      session: this.session,
      items: lessonMoves(watch, this.level.size).map((move, i) => ({ move, title: this.title, text: HINT_WORDS[watch].why[i] })),
      intro: say,
      outro: 'That is the whole sequence. Watch it again if you like!',
      closeText: 'Next',
      onClose: () => {
        this.watcher = null;
        this.goTo(this.number + 1);
      },
    });
    this.watcher.begin();
  }

  turned(change) {
    if (this.watcher) { this.watcher.turned(change); return; }
    const { kind, move } = change;
    if (!move || this.table.player.session !== this.session) return;
    this.isAsking = false;
    if (this.path && !this.isDone) {
      const result = kind === 'undo' ? this.path.undo(move) : this.path.turn(move);
      if (result === 'done') this.finishStep();
    }
    if (this.step.task === 'turn' && !isWholeCubeTurn(move, this.level.size)) this.finishStep();
    this.checkTask();
    this.show();
  }

  checkTask() {
    if (this.step.task === 'tidy' && this.session.cube.isSolved()) this.finishStep();
  }

  finishStep() {
    if (this.isDone) return;
    this.isDone = true;
    this.praise = pickMessage('praise');
  }

  /** Called on every frame, because she looks around by dragging the sky. */
  looked() {
    if (this.watcher) { this.watcher.looked(); return; }
    const { spin } = this.table.picture;
    if (this.step.task === 'look' && !this.isDone && ['U', 'F'].some((side) => spin.names[side] === 'D')) {
      this.finishStep();
      this.show();
    }
    // Zib says "do R", so R must be on the right when she does it.
    if (this.path && !this.isDone && spin.isResting && !spin.isHome) spin.goHome();
  }

  get title() {
    return `Lesson: ${this.number + 1} of ${this.level.lesson.length}`;
  }

  get isAstray() {
    return !this.isDone && this.path?.astray.length > 0;
  }

  show() {
    const { step, table } = this;
    const next = this.path && !this.isDone && !this.isAstray ? this.path.next : null;
    const hasTurned = this.session.done.length !== this.turnsBefore;
    const glow = step.glow && !hasTurned ? piecesToGlow(step.glow, this.session.cube, this.level.lessonWords) : [];
    table.picture.showTip({ glow, arrow: next });
    table.bar.show({
      title: this.title,
      move: next ? moveToText(next, this.level.size) : '',
      text: table.words(this.text),
      buttons: this.isAstray ? this.astrayButtons : this.buttons,
    });
  }

  get text() {
    if (this.praise && this.step.do) return this.praise;
    if (this.praise) return `${this.praise} ${this.step.after ?? ''}`.trim();
    if (this.isAstray) {
      if (!this.isAsking) return 'That was a different turn. No problem! What would you like?';
      return `The turn on the path was ${moveToText(this.path.next, this.level.size)}. ${this.why}`;
    }
    return this.path?.index > 0 ? this.why : this.step.say;
  }

  get why() {
    const name = this.step.do;
    return SEQUENCES[name] ? HINT_WORDS[name].why[this.path.index] : this.step.say;
  }

  get buttons() {
    const { number, isDone } = this;
    const back = number > 0 ? [{ icon: 'back', text: 'Back', onClick: () => this.goTo(number - 1, true) }] : [];
    if (number === this.level.lesson.length - 1 && isDone) return [...back, ...this.endButtons];
    const forward = { icon: 'right', text: isDone ? 'Next' : 'Skip', isMain: isDone, onClick: () => this.skip() };
    return [...back, forward];
  }

  skip() {
    if (this.number < this.level.lesson.length - 1) this.goTo(this.number + 1);
    else { this.isDone = true; this.show(); }
  }

  get astrayButtons() {
    return [
      { icon: 'undo', text: 'Undo', isMain: true, onClick: () => this.table.player.undo() },
      ...(this.isAsking ? [] : [{ icon: 'help', text: 'Show me why', onClick: () => { this.isAsking = true; this.show(); } }]),
      { icon: 'right', text: 'Keep going', onClick: () => this.skip() },
    ];
  }

  togglePlay() {
    this.watcher?.togglePlay();
  }

  pause() {
    this.watcher?.pause();
  }

  close() {
    this.watcher?.close();
    this.watcher = null;
  }
}
