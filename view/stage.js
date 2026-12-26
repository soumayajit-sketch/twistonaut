// The camera, the canvas and the drawing loop.

import * as THREE from '../vendor/three/three.module.js';
import { QUALITY, QualityWatcher } from './quality.js';

const VIEW_ANGLE = 30;
const LONGEST_STEP = 100;
// The cube spins inside a ball this wide, so it never touches the edge of the screen.
const BALL_WIDTH = 5.5;

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(VIEW_ANGLE, 1, 0.5, 200);
    this.freeArea = { left: 0, top: 0, right: 0, bottom: 0 };
    this.zoom = 1;
    this.quality = 'high';
    this.watcher = new QualityWatcher();
    this.onQuality = () => {};
    this.eachFrame = [];
  }

  start() {
    let before = performance.now();
    this.renderer.setAnimationLoop((now) => {
      const passed = Math.max(0, now - before);
      before = now;
      const lower = this.watcher.check(passed, this.quality);
      if (lower) this.setQuality(lower);
      // After a hidden tab the first step would be huge, so we shorten it.
      for (const update of this.eachFrame) update(Math.min(passed, LONGEST_STEP));
      this.renderer.render(this.scene, this.camera);
    });
  }

  setQuality(name) {
    this.quality = name;
    this.watcher.startAgain();
    this.renderer.shadowMap.enabled = QUALITY[name].shadows;
    this.resize();
    this.onQuality(QUALITY[name]);
  }

  /** `freeArea` is how many pixels the buttons cover on each side. */
  resize(freeArea = this.freeArea) {
    this.freeArea = freeArea;
    const { clientWidth: width, clientHeight: height } = this.canvas;
    if (width === 0 || height === 0) return;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, QUALITY[this.quality].sharpness));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    // Slide the picture so the cube sits in the middle of the free space.
    const slideX = (freeArea.right - freeArea.left) / 2;
    const slideY = (freeArea.bottom - freeArea.top) / 2;
    this.camera.setViewOffset(width, height, slideX, slideY, width, height);
    this.placeCamera();
  }

  setZoom(zoom) {
    this.zoom = Math.min(1.7, Math.max(0.6, zoom));
    this.placeCamera();
  }

  placeCamera() {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    const { left, right, top, bottom } = this.freeArea;
    const space = Math.max(120, Math.min(width - left - right, height - top - bottom));
    const halfAngle = THREE.MathUtils.degToRad(VIEW_ANGLE / 2);
    this.camera.position.z = (BALL_WIDTH * height) / (2 * Math.tan(halfAngle) * space * this.zoom);
    this.camera.updateMatrixWorld();
  }
}
