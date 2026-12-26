// Paper confetti that falls when a cube is solved.

import * as THREE from '../vendor/three/three.module.js';

const COUNT = 150;
const SECONDS = 4.5;
const GRAVITY = 3.2;
const COLOURS = ['#ffd166', '#ff7a8a', '#7ee0b5', '#7db8ff', '#f7f5ef', '#c79bff'];

export class Confetti {
  constructor(scene) {
    const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false });
    this.papers = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.1, 0.16), material, COUNT);
    this.papers.frustumCulled = false;
    this.papers.visible = false;
    for (let i = 0; i < COUNT; i += 1) {
      this.papers.setColorAt(i, new THREE.Color(COLOURS[i % COLOURS.length]));
    }
    this.pieces = [];
    this.guide = new THREE.Object3D();
    scene.add(this.papers);
  }

  start() {
    this.age = 0;
    this.papers.visible = true;
    this.pieces = Array.from({ length: COUNT }, () => ({
      place: new THREE.Vector3(spread(1.5), spread(0.6), 1.5 + spread(1)),
      speed: new THREE.Vector3(spread(3), 3.4 + spread(2), spread(1.6)),
      turn: new THREE.Vector3(spread(3), spread(3), spread(3)),
      spin: new THREE.Vector3(spread(6), spread(6), spread(6)),
    }));
  }

  stop() {
    this.papers.visible = false;
  }

  update(milliseconds) {
    if (!this.papers.visible) return;
    const seconds = milliseconds / 1000;
    this.age += seconds;
    if (this.age > SECONDS) this.stop();
    const size = Math.min(1, (SECONDS - this.age) * 2); // Shrinks away at the end.
    this.pieces.forEach(({ place, speed, turn, spin }, i) => {
      speed.y = Math.max(-1.7, speed.y - GRAVITY * seconds); // Paper falls slowly.
      speed.x *= 1 - 0.8 * seconds;
      place.addScaledVector(speed, seconds);
      turn.addScaledVector(spin, seconds);
      this.guide.position.copy(place);
      this.guide.rotation.set(turn.x, turn.y, turn.z);
      this.guide.scale.setScalar(Math.max(0, size));
      this.guide.updateMatrix();
      this.papers.setMatrixAt(i, this.guide.matrix);
    });
    this.papers.instanceMatrix.needsUpdate = true;
  }
}

function spread(amount) {
  return (Math.random() * 2 - 1) * amount;
}
