// The four steps of a hint. She chooses how far to go:
//
//   1  a question that makes her think
//   2  the piece to look at glows
//   3  an arrow shows the next move
//   4  Zib makes the move and explains it
//
// On the Word Cube the question is about the meaning, and a step more says
// which word comes next.
//
// It knows nothing about the screen. After each change, `state` says what to
// show. When Zib plays along with her (`isGuided`), it starts at the arrow and
// keeps going to the end.

import { isWholeCubeTurn } from '../engine/move.js';
import { PathFollower } from './path-follower.js';
import { makePlan } from './planner.js';
import { whyFor, wordsOf } from './words.js';

const STEPS = ['question', 'piece', 'arrow'];
const WORD_STEPS = ['question', 'word', 'piece', 'arrow'];

export class Hinter {
  /**
   * `help` counts what she used, and `onHelp` hears about it at once.
   * `getNames` says how she is looking at the cube.
   */
  constructor({ session, goal, solver, getNames, help, onHelp = () => {}, isGuided = false }) {
    Object.assign(this, { session, goal, solver, getNames, help, onHelp, isGuided });
    this.steps = goal.hints === 'words' ? WORD_STEPS : STEPS;
    this.forget();
  }

  forget() {
    this.level = 0;
    this.step = null;
    this.path = null;
    this.explained = '';
    this.hasLeft = false;
  }

  get size() {
    return this.session.cube.size;
  }

  get isFinished() {
    return this.goal.isDone(this.session.cube, this.getNames());
  }

  /** The last step before Zib does it: the arrow. */
  get top() {
    return this.steps.length;
  }

  get isAstray() {
    return this.path !== null && this.path.astray.length > 0;
  }

  /** Go one step further, up to the arrow. */
  async further() {
    if (this.isFinished) return;
    this.hasLeft = false;
    if (!this.step) await this.plan(this.isGuided ? this.top : 1);
    else if (this.level < this.top) this.goTo(this.level + 1);
  }

  async plan(level) {
    const names = this.getNames();
    const turns = this.session.done.length;
    const steps = await makePlan({ session: this.session, names, goal: this.goal, solver: this.solver });
    // She may have turned something while the solver was thinking.
    if (this.session.done.length !== turns) return this.plan(level);
    const [step] = steps;
    this.step = step;
    this.names = names;
    this.path = new PathFollower(step.moves.slice(step.skip));
    this.goTo(level);
    return undefined;
  }

  goTo(level) {
    if (level > this.level) {
      const name = this.steps[level - 1];
      const counted = name === 'word' ? 'question' : name; // Saying the next word shows nothing on the cube.
      this.help[counted] += 1;
      this.onHelp(counted);
    }
    this.level = level;
  }

  /** The move Zib would make. Turning it is the caller's job. */
  takeMove() {
    const move = this.path.next;
    this.help.move += 1;
    this.explained = this.why;
    return move;
  }

  get why() {
    return whyFor(this.step, this.step.skip + this.path.index);
  }

  /** Call this after every turn she or Zib makes. */
  async turned(move, isUndo) {
    if (!this.step || this.isFinished) return;
    const wanted = this.path.next;
    const isLooking = isWholeCubeTurn(move, this.size) && !(wanted && isWholeCubeTurn(wanted, this.size));
    if (isLooking) {
      this.path.carry(move);
      return;
    }
    const result = isUndo ? this.path.undo(move) : this.path.turn(move);
    if (result === 'done') await this.finishStep();
    // With only a question on screen she is free to try something else.
    else if (result === 'astray' && this.level < this.top) {
      this.forget();
      this.hasLeft = true;
    }
  }

  async finishStep() {
    const { explained } = this;
    this.forget();
    if (this.isGuided && !this.isFinished) await this.plan(this.top);
    this.explained = explained;
  }

  /** She went another way on purpose, so make a new plan from here. */
  async keepGoing() {
    const { level } = this;
    this.forget();
    if (!this.isFinished) await this.plan(level || 1);
  }

  /** She looked at the cube from another side. Plans that say how to hold it may be out of date. */
  async looked() {
    const names = this.getNames();
    if (this.step && this.goal.hints === 'words' && names !== this.lastNames) {
      this.lastNames = names;
      if (this.isFinished) return true; // Looking at a word can be enough to finish it.
    }
    if (!this.step || this.isAstray || this.path.index > 0 || this.step.skip > 0) return false;
    if (names.U === this.names.U && names.F === this.names.F) return false;
    const { step: { kind }, level } = this;
    this.step = null;
    await this.plan(level);
    if (this.step.kind !== kind && !this.isGuided) this.forget();
    return true;
  }

  /** What to show: words, glowing pieces, and the move for the arrow. */
  get state() {
    if (this.isFinished) return { kind: 'finished', text: this.explained, glow: [], arrow: null };
    if (this.hasLeft) return { kind: 'left', text: '', glow: [], arrow: null };
    if (!this.step) return { kind: 'resting', text: this.explained, glow: [], arrow: null };
    const words = wordsOf(this.step);
    const { title } = words;
    if (this.isAstray) return { kind: 'astray', title, text: this.why, glow: [], arrow: null };
    const kind = this.steps[this.level - 1];
    if (kind === 'question') return { kind, title, text: words.ask, glow: [], arrow: null };
    if (kind === 'word') return { kind, title, text: words.next, glow: [], arrow: null };
    if (kind === 'piece') return { kind, title, text: words.look, glow: this.step.focus, arrow: null };
    const isStart = this.path.index === 0 && this.step.skip === 0;
    const isSequence = Array.isArray(words.why);
    let text = this.why;
    if (this.isGuided && isStart) text = isSequence ? words.look : `${words.look} ${text}`;
    // One or two pieces are easy to follow. With more, it is clearer to light up the layer.
    const glow = this.step.focus.length <= 2 ? this.step.focus : [];
    return { kind: 'arrow', title, text, glow, arrow: this.path.next };
  }
}
