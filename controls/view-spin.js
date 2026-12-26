// How the whole cube is tilted on screen. She can roll it any way she likes.
// This never changes the puzzle, only where we look at it from.

import * as THREE from '../vendor/three/three.module.js';
import { FACES } from '../engine/faces.js';
import { findViewNames } from './view-names.js';
import { easeInOut } from '../view/easing.js';

const TURN_PER_PIXEL = 0.0085;
const SLOWDOWN_PER_SECOND = 3.2;
const STRAIGHTEN_TIME = 450;
const DRIFT_SPEED = 0.22; // radians per second

// The clear angle: the front faces her, and the top and right side show too.
const CLEAR_TILT = new THREE.Quaternion().setFromEuler(
  new THREE.Euler(THREE.MathUtils.degToRad(27), THREE.MathUtils.degToRad(-33), 0, 'XYZ'));

export class ViewSpin {
  constructor(object, animator) {
    this.object = object;
    this.animator = animator;
    this.speed = new THREE.Vector2();
    this.isHeld = false;
    this.hasMomentum = true;
    this.driftAround = null;
    this.glideNumber = 0;
    this.isGliding = false;
    object.quaternion.copy(CLEAR_TILT);
    this.names = null;
    this.updateNames();
  }

  hold() {
    this.isHeld = true;
    this.takeOver(); // Stops a glide that is still moving.
  }

  /** Roll with the finger. `seconds` is the time since the last movement. */
  drag(x, y, seconds) {
    this.roll(x * TURN_PER_PIXEL, y * TURN_PER_PIXEL);
    const speed = new THREE.Vector2(x, y).multiplyScalar(TURN_PER_PIXEL / Math.max(seconds, 0.008));
    this.speed.lerp(speed, 0.4);
  }

  letGo(secondsSinceMoved = 0) {
    this.isHeld = false;
    if (secondsSinceMoved > 0.08 || !this.hasMomentum) this.speed.set(0, 0);
    this.speed.clampLength(0, 6);
  }

  roll(sideways, upwards) {
    const angle = Math.hypot(sideways, upwards);
    if (angle === 0) return;
    const axis = new THREE.Vector3(upwards / angle, sideways / angle, 0);
    this.object.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, angle)).normalize();
    this.updateNames();
  }

  /** One full spin about the cube's own top, ending exactly where it began. */
  twirl(milliseconds) {
    const start = this.takeOver();
    const from = this.object.quaternion.clone();
    const top = new THREE.Vector3(...FACES[this.names.U].normal);
    return this.animator.play(milliseconds, (t) => {
      if (start !== this.glideNumber) return;
      const turned = new THREE.Quaternion().setFromAxisAngle(top, easeInOut(t) * Math.PI * 2);
      this.object.quaternion.copy(from).multiply(turned);
      this.updateNames();
    });
  }

  /** Turn slowly by itself, for the Home screen. */
  setDrifting(isDrifting) {
    this.driftAround = isDrifting ? new THREE.Vector3(...FACES[this.names.U].normal) : null;
  }

  drift(seconds) {
    const step = new THREE.Quaternion().setFromAxisAngle(this.driftAround, seconds * DRIFT_SPEED);
    this.object.quaternion.multiply(step).normalize();
    this.updateNames();
  }

  update(milliseconds) {
    if (this.driftAround && this.hasMomentum && !this.isHeld) this.drift(milliseconds / 1000);
    if (this.isHeld || this.speed.lengthSq() < 0.0004) return;
    const seconds = milliseconds / 1000;
    this.roll(this.speed.x * seconds, this.speed.y * seconds);
    this.speed.multiplyScalar(Math.exp(-SLOWDOWN_PER_SECOND * seconds));
  }

  // Only the newest glide may move the cube. Each one gets its own number.
  takeOver() {
    this.speed.set(0, 0);
    this.isGliding = false;
    this.glideNumber += 1;
    return this.glideNumber;
  }

  /** Nobody is rolling the cube, and it is not rolling by itself. */
  get isResting() {
    return !this.isHeld && !this.isGliding && this.speed.lengthSq() < 0.0004;
  }

  /** True when the engine's own U, R and F are on top, on the right and in front. */
  get isHome() {
    return this.names.U === 'U' && this.names.F === 'F';
  }

  /** Glide to the angle that every level starts from. */
  goHome() {
    return this.straighten({ U: 'U', R: 'R', F: 'F' });
  }

  /** Returns a function that brings back exactly this view. */
  rememberView() {
    const before = this.object.quaternion.clone();
    return () => {
      this.takeOver();
      this.object.quaternion.copy(before);
      this.updateNames();
    };
  }

  /** Glide to a clear angle, keeping the same faces on top and in front. */
  straighten(names = this.names) {
    const number = this.takeOver();
    this.isGliding = true;
    const from = this.object.quaternion.clone();
    const to = CLEAR_TILT.clone().multiply(facingWith(names));
    return this.animator.play(STRAIGHTEN_TIME, (t) => {
      if (number !== this.glideNumber) return;
      this.object.quaternion.slerpQuaternions(from, to, easeInOut(t));
      this.isGliding = t < 1;
      this.updateNames();
    });
  }

  updateNames() {
    const intoCube = this.object.quaternion.clone().invert();
    const direction = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(intoCube).toArray();
    this.names = findViewNames({ up: direction(0, 1, 0), towards: direction(0, 0, 1) }, this.names);
  }
}

// The rotation that brings the named right, up and front faces to x, y and z.
function facingWith(names) {
  const [right, up, front] = ['R', 'U', 'F'].map((name) => new THREE.Vector3(...FACES[names[name]].normal));
  const matrix = new THREE.Matrix4().makeBasis(right, up, front).transpose();
  return new THREE.Quaternion().setFromRotationMatrix(matrix);
}
