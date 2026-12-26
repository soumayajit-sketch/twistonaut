// Joins the engine to the 3D view. Every turn, from any button, key or drag,
// goes through here one at a time, so the two can never disagree.

import { TurnQueue } from '../engine/turn-queue.js';
import { easeInOut, easeOut, turnWithSettle } from '../view/easing.js';
import { moveFromQuarters, restingQuarters } from './drag-math.js';

const QUARTER = Math.PI / 2;
const SCRAMBLE_TURN_TIME = 70;
const HURRY = 4;

export class CubePlayer {
  constructor({ session, view, animator, settings, onChange }) {
    this.session = session;
    this.view = view;
    this.animator = animator;
    this.settings = settings; // { turnTime, reducedMotion }
    this.onChange = onChange;
    this.drag = null;
    this.queue = new TurnQueue((step) => this.playStep(step));
    view.showCube(session.cube);
  }

  /** `by` is 'zib' when Zib makes the turn for her. */
  turn(move, by = 'her') { this.queue.add({ kind: 'turn', move, by }); }

  undo() { this.queue.add({ kind: 'undo' }); }

  redo() { this.queue.add({ kind: 'redo' }); }

  /** Show another puzzle once the turns already in the line are done. */
  open(session, scrambleMoves = []) {
    this.queue.add({ kind: 'open', session });
    for (const move of scrambleMoves) this.queue.add({ kind: 'scramble', move });
  }

  /** Forget turns that have not started, when their puzzle is being replaced. */
  dropWaitingTurns() {
    this.queue.clear();
  }

  get isFree() {
    return !this.drag && !this.queue.isTurning;
  }

  /** Finish waiting turns quickly, because she already wants to do the next one. */
  hurryUp() {
    this.animator.hurry = HURRY;
  }

  async playStep(step) {
    if (this.drag) await this.drag.finished;
    if (step.kind === 'open') this.session = step.session;
    const move = this.applyToEngine(step);
    if (move) await this.animate(move, step.kind === 'scramble');
    this.settle(move, step.kind, step.by);
  }

  // Undo and redo ask the engine only when their time comes, because earlier
  // turns in the line may still change what there is to undo.
  applyToEngine({ kind, move }) {
    if (kind === 'undo') return this.session.undo();
    if (kind === 'redo') return this.session.redo();
    if (kind === 'scramble') this.session.addScrambleTurn(move);
    if (kind === 'turn') this.session.turn(move);
    return move ?? null;
  }

  animate(move, isScramble) {
    const { turnTime, reducedMotion } = this.settings;
    const goal = move.direction * move.turns * QUARTER;
    let time = turnTime * (move.turns === 2 ? 1.4 : 1);
    if (isScramble) time = reducedMotion ? 0 : SCRAMBLE_TURN_TIME;
    // With many turns waiting, go faster so she never has to wait long.
    time /= 1 + 0.5 * (isScramble ? 0 : this.queue.waiting.length);
    const shape = reducedMotion || isScramble ? easeInOut : turnWithSettle;
    this.view.holdLayers(move);
    return this.animator.play(time, (t) => this.view.turnHeldLayers(goal * shape(t)));
  }

  settle(move, kind, by = 'her') {
    if (this.queue.waiting.length === 0) this.animator.hurry = 1;
    this.view.showCube(this.session.cube);
    this.onChange({ kind, move, by });
  }

  /** Start turning a layer by hand. Returns false if another turn is still moving. */
  startDrag(turn) {
    if (!this.isFree) return false;
    let finish;
    const finished = new Promise((resolve) => { finish = resolve; });
    this.drag = { turn, angle: 0, finished, finish };
    this.view.holdLayers(turn);
    return true;
  }

  dragTo(angle) {
    this.drag.angle = angle;
    this.view.turnHeldLayers(angle);
  }

  /** Let go: glide to the nearest resting place, then tell the engine. */
  async endDrag(speed = 0) {
    const { turn, angle, finish } = this.drag;
    const quarters = restingQuarters(angle, speed);
    const goal = quarters * QUARTER;
    const time = this.settings.turnTime * Math.min(1, Math.abs(goal - angle) / QUARTER + 0.15);
    await this.animator.play(time, (t) => this.view.turnHeldLayers(angle + (goal - angle) * easeOut(t)));

    const move = moveFromQuarters(turn, quarters);
    if (move) this.session.turn(move);
    this.settle(move, 'turn');
    this.drag = null;
    finish();
  }
}
