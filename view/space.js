// The calm space around the cube: slow stars and a soft floating platform.
// The colours of the sky itself are in ui/style.css.

import * as THREE from '../vendor/three/three.module.js';
import { createRandom } from '../engine/random.js';

const STAR_GROUPS = [
  { count: 700, size: 2.4, brightness: 0.8, speed: 0.004 },
  { count: 90, size: 5, brightness: 0.95, speed: 0.007 },
];

export class Space {
  constructor(scene) {
    const dot = createSoftDot();
    this.groups = STAR_GROUPS.map((group, i) => {
      const stars = createStars(group, dot, createRandom(i + 7));
      scene.add(stars);
      return { ...group, stars };
    });
    this.isStill = false;
    scene.add(createPlatform(dot));
  }

  setAmount(amount) {
    for (const { stars, count } of this.groups) {
      stars.geometry.setDrawRange(0, Math.round(count * amount));
    }
  }

  update(milliseconds) {
    if (this.isStill) return;
    for (const { stars, speed } of this.groups) stars.rotation.y += speed * milliseconds / 1000;
  }
}

function createStars({ count, size, brightness }, dot, random) {
  const places = [];
  for (let i = 0; i < count; i += 1) {
    const height = random() * 2 - 1;
    const angle = random() * Math.PI * 2;
    const ring = Math.sqrt(1 - height * height);
    const distance = 60 + random() * 40;
    places.push(ring * Math.cos(angle) * distance, height * distance, ring * Math.sin(angle) * distance);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  return new THREE.Points(geometry, new THREE.PointsMaterial({
    map: dot, size: size * Math.min(2, window.devicePixelRatio), sizeAttenuation: false,
    transparent: true, opacity: brightness, depthWrite: false, color: '#fff4e4',
  }));
}

function createPlatform(dot) {
  const material = new THREE.MeshStandardMaterial({
    map: dot, color: '#8f7bd6', transparent: true, opacity: 0.55, roughness: 1, depthWrite: false,
  });
  const platform = new THREE.Mesh(new THREE.CircleGeometry(3.6, 48), material);
  platform.position.y = -2.35;
  platform.rotation.x = -Math.PI / 2 + 0.2; // Tipped a little, so we can see the shadow on it.
  platform.receiveShadow = true;
  return platform;
}

function createSoftDot() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const pen = canvas.getContext('2d');
  const glow = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(0.45, 'rgba(255,255,255,0.55)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  pen.fillStyle = glow;
  pen.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
