// Shows the steps of a hint in Zib's bar. The thinking is done in
// lessons/hinter.js. With `isGuided`, Zib plays along to the end.

import { moveToText } from '../engine/notation.js';
import { toSeenMove } from '../controls/view-names.js';
import { judgeAstray } from '../coach/judge-turn.js';
import { Hinter } from '../lessons/hinter.js';
import { pickMessage } from './guide.js';

const PATIENCE = 150; // A quick answer needs no "let me think".

export class HintPlayer {
  constructor({ table, session, goal, help, onHelp, isGuided = false, onClose, onFinish, onWatch }) {
    Object.assign(this, { table, session, isGuided, onClose, onFinish, onWatch });
    this.hinter = new Hinter({ session, goal, help, onHelp, isGuided, solver: table.solver, getNames: table.names });
  }

  begin() {
    return this.after(() => this.hinter.further());
  }

  /** Do some thinking, then show the result. */
  async after(think) {
    const slow = setTimeout(() => this.table.bar.think(), PATIENCE);
    try {
      await think();
      if (!this.isClosed) this.show();
    } catch (problem) {
      console.error(problem);
      if (!this.isClosed) this.table.bar.show({ text: 'My antenna is buzzing. Make a turn, and ask me again.', buttons: [this.closeButton] });
    } finally {
      clearTimeout(slow);
    }
  }

  turned({ kind, move }) {
    if (!move || this.table.player.session !== this.session) return undefined;
    this.isZibTurning = false;
    this.isAsking = false;
    return this.after(() => this.hinter.turned(move, kind === 'undo'));
  }

  /** Call this when she has looked at the cube from another side. */
  async looked() {
    if (this.isLooking || this.isClosed || !(this.hinter.step || this.isGuided)) return;
    // Words must face her, so we wait until the cube has stopped rolling.
    if (this.hinter.goal.hints === 'words' && !this.table.picture.spin.isResting) return;
    this.isLooking = true;
    try {
      const { names } = this.hinter;
      if (await this.hinter.looked() || names !== this.hinter.names) this.show();
      else this.showMoveName();
    } finally {
      this.isLooking = false;
    }
  }

  // The letters follow what she sees, so they change when she rolls the cube.
  showMoveName() {
    const { state } = this.hinter;
    if (state.kind === 'arrow' && this.nameOf(state.arrow) !== this.shownName) this.show();
  }

  further() {
    if (this.hinter.state.kind !== 'arrow') return this.after(() => this.hinter.further());
    if (this.isZibTurning) return undefined;
    this.isZibTurning = true;
    this.table.player.turn(this.hinter.takeMove(), 'zib');
    return undefined;
  }

  get closeButton() {
    return { icon: 'close', text: 'Close', onClick: () => this.leave() };
  }

  show() {
    const { state } = this.hinter;
    if (state.kind === 'finished') { this.onFinish(); return; }
    if (state.kind === 'left') { this.leave(); return; }
    this.table.picture.showTip(state);
    this.shownName = state.arrow ? this.nameOf(state.arrow) : '';
    this.table.bar.show({ title: this.table.words(state.title ?? ''), ...this.describe(state) });
  }

  describe(state) {
    const text = this.table.words(state.text);
    const more = (words) => ({ icon: 'hint', text: words, isMain: true, onClick: () => this.further() });
    const close = this.isGuided ? [] : [this.closeButton];
    const watch = this.onWatch ? [{ icon: 'watch', text: 'Watch it solve', onClick: this.onWatch }] : [];
    const isWords = this.hinter.goal.hints === 'words';
    if (state.kind === 'question') return { text, buttons: [more(isWords ? 'What comes next?' : 'Show me where'), ...watch, ...close] };
    if (state.kind === 'word') return { text, buttons: [more('Show me where'), ...close] };
    if (state.kind === 'piece') return { text: text + this.whereToLook(state.glow), buttons: [more('Show me the turn'), ...close] };
    if (state.kind === 'arrow') {
      const { explained } = this.hinter;
      this.hinter.explained = '';
      const before = explained && !this.isGuided ? `${this.table.words(explained)} Next: ` : '';
      return { text: before ? `${before}${text}` : text, move: this.shownName, buttons: [{ ...more('Do it for me'), isMain: false }, ...close] };
    }
    if (state.kind === 'astray') return this.describeAstray(text);
    return { text: text || pickMessage('praise'), buttons: [more('Another hint'), ...close] };
  }

  /** From the front she sees only the top, the front and the right side. */
  whereToLook(pieceIds) {
    const cube = this.session.cube.seenWith(this.table.names());
    const isBehind = pieceIds.every((id) => cube.pieces[id].position.every((value) => value <= 0));
    if (!isBehind && this.hinter.step.words?.isHidden?.(cube)) return ' Look for the text on a side you cannot see now. Drag the sky to look around!';
    return isBehind ? ' It is hiding at the back. Drag the sky to find it!' : '';
  }

  describeAstray(why) {
    return {
      text: this.isAsking
        ? `${this.table.words(judgeAstray(this.hinter))} The turn on the path was ${this.nameOf(this.hinter.path.next)}. ${why}`
        : 'That was a different turn. No problem! What would you like?',
      buttons: [
        { icon: 'undo', text: 'Undo', isMain: true, onClick: () => this.table.player.undo() },
        ...(this.isAsking ? [] : [{ icon: 'help', text: 'Show me why', onClick: () => { this.isAsking = true; this.show(); } }]),
        { icon: 'right', text: 'Keep going', onClick: () => this.after(() => this.hinter.keepGoing()) },
      ],
    };
  }

  nameOf(move) {
    return moveToText(toSeenMove(move, this.table.names()), this.session.cube.size);
  }

  leave() {
    this.close();
    this.onClose();
  }

  close() {
    this.isClosed = true;
  }
}
