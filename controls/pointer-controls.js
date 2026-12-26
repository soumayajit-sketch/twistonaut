// Mouse and touch. A drag that starts on the cube turns a layer. A drag that
// starts outside the cube rolls the view. Two fingers or the wheel zoom.

import * as THREE from '../vendor/three/three.module.js';
import {
  chooseTurn, dragAngle, followFrom, moveFromQuarters, possibleTurns, restingQuarters, speedAtRelease, stickerAt,
} from './drag-math.js';

const SHORTEST_RADIAN = 0.45; // compared with the size of the cube on screen

export class PointerControls {
  /** `layersFor(turn)` says which layers turn when she drags one of them. */
  constructor({ stage, cubeView, spin, player, onZoom, layersFor = ({ layers }) => layers }) {
    Object.assign(this, { stage, cubeView, spin, player, onZoom, layersFor });
    this.pointers = new Map();
    this.canTurnLayers = true;
    this.action = null; // null, 'look', 'choose', 'turn' or 'zoom'
    this.listen(stage.canvas);
  }

  listen(canvas) {
    canvas.addEventListener('pointerdown', (event) => this.down(event));
    canvas.addEventListener('pointermove', (event) => this.move(event));
    canvas.addEventListener('pointerup', (event) => this.up(event, true));
    canvas.addEventListener('pointercancel', (event) => this.up(event, false));
    // If a card opens during a drag, the canvas never hears that she let go.
    canvas.addEventListener('lostpointercapture', (event) => this.up(event, false));
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    canvas.addEventListener('wheel', (event) => {
      event.preventDefault();
      this.zoomBy(Math.exp(-Math.max(-120, Math.min(120, event.deltaY)) * 0.0012));
    }, { passive: false });
  }

  down(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    this.stage.canvas.setPointerCapture(event.pointerId);
    this.pointers.set(event.pointerId, this.placeOf(event));
    if (this.pointers.size === 1) this.startOneFinger(event);
    else if (this.pointers.size === 2 && this.action !== 'turn') this.startZoom();
  }

  startOneFinger(event) {
    const place = this.placeOf(event);
    this.mainPointer = event.pointerId;
    const point = this.canTurnLayers && this.pointOnCube(place);
    this.spin.hold();
    this.path = [{ place, time: event.timeStamp }];
    if (!point) {
      this.action = 'look';
      return;
    }
    this.action = 'choose';
    this.start = place;
    this.turn = null;
    this.isTurning = false;
    this.angle = 0;
    const sticker = stickerAt(point, this.cubeView.size);
    this.turns = possibleTurns(sticker, this.cubeView.size, (p) => this.toScreen(p));
  }

  startZoom() {
    this.spin.letGo(1);
    this.action = 'zoom';
    this.fingerGap = this.gapBetweenFingers();
  }

  move(event) {
    if (!this.pointers.has(event.pointerId)) return;
    const place = this.placeOf(event);
    this.pointers.set(event.pointerId, place);
    if (this.action === 'zoom') {
      const gap = this.gapBetweenFingers();
      this.zoomBy(gap / this.fingerGap);
      this.fingerGap = gap;
      return;
    }
    if (event.pointerId !== this.mainPointer) return;
    this.path.push({ place, time: event.timeStamp });
    if (this.path.length > 12) this.path.shift();
    if (this.action === 'look') this.look();
    else if (this.action === 'choose' || this.action === 'turn') this.dragLayer(place);
  }

  look() {
    const [before, now] = this.path.slice(-2);
    const [x, y] = minus(now.place, before.place);
    this.spin.drag(x, y, (now.time - before.time) / 1000);
  }

  dragLayer(place) {
    if (this.action === 'choose') {
      const drag = minus(place, this.start);
      this.turn = chooseTurn(this.turns, drag);
      if (!this.turn) return;
      this.turn = { ...this.turn, layers: this.layersFor(this.turn) };
      this.action = 'turn';
      this.start = followFrom(this.start, drag);
    }
    this.angle = this.angleAt(place);
    // If an earlier turn is still moving, hurry it along and join in afterwards.
    if (!this.isTurning) this.isTurning = this.player.startDrag(this.turn);
    if (this.isTurning) this.player.dragTo(this.angle);
    else this.player.hurryUp();
  }

  up(event, isNormal) {
    if (!this.pointers.delete(event.pointerId)) return;
    if (this.action === 'zoom') {
      if (this.pointers.size < 2) this.action = null;
      return;
    }
    if (event.pointerId !== this.mainPointer) return;
    if (this.action === 'look') this.spin.letGo((event.timeStamp - this.path.at(-1).time) / 1000);
    else this.spin.letGo(1);
    if (this.action === 'turn') this.releaseLayer(isNormal ? this.flickSpeed(event.timeStamp) : 0);
    this.action = null;
  }

  angleAt(place) {
    return dragAngle(this.turn, minus(place, this.start), this.shortestRadian());
  }

  releaseLayer(speed) {
    if (this.isTurning) {
      this.player.endDrag(speed);
      return;
    }
    // The whole drag happened while another turn was moving. It still counts.
    const move = moveFromQuarters(this.turn, restingQuarters(this.angle, speed));
    if (move) this.player.turn(move);
  }

  /** Speed over the last moments, in radians per second. */
  flickSpeed(now) {
    return speedAtRelease(this.path.map(({ place, time }) => ({ time, angle: this.angleAt(place) })), now);
  }

  zoomBy(amount) {
    this.stage.setZoom(this.stage.zoom * amount);
    this.onZoom?.();
  }

  gapBetweenFingers() {
    const [a, b] = [...this.pointers.values()];
    return Math.max(20, Math.hypot(...minus(a, b)));
  }

  placeOf(event) {
    const box = this.stage.canvas.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  }

  /** Where the finger touches the cube, measured in pieces, or null if it misses. */
  pointOnCube([x, y]) {
    const { clientWidth, clientHeight } = this.stage.canvas;
    const { object, size } = this.cubeView;
    object.updateWorldMatrix(true, false);
    const caster = new THREE.Raycaster();
    caster.setFromCamera(new THREE.Vector2((x / clientWidth) * 2 - 1, 1 - (y / clientHeight) * 2), this.stage.camera);
    const ray = caster.ray.applyMatrix4(object.matrixWorld.clone().invert());
    const half = new THREE.Vector3().setScalar(size / 2);
    const hit = ray.intersectBox(new THREE.Box3(half.clone().negate(), half), new THREE.Vector3());
    return hit && hit.toArray();
  }

  toScreen(point) {
    const { clientWidth, clientHeight } = this.stage.canvas;
    const { object } = this.cubeView;
    const place = object.localToWorld(new THREE.Vector3(...point)).project(this.stage.camera);
    return [(place.x + 1) / 2 * clientWidth, (1 - place.y) / 2 * clientHeight];
  }

  shortestRadian() {
    const { size } = this.cubeView;
    const middle = this.toScreen([0, 0, 0]);
    const { object } = this.cubeView;
    // Measure across the screen, so the cube's tilt does not matter.
    const sideways = new THREE.Vector3(size / 2, 0, 0).applyQuaternion(object.quaternion.clone().invert());
    return Math.hypot(...minus(this.toScreen(sideways.toArray()), middle)) * SHORTEST_RADIAN;
  }
}

function minus(a, b) {
  return [a[0] - b[0], a[1] - b[1]];
}
