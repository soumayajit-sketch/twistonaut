// The two shapes every cube is built from: a rounded block and a sticker.
// All sizes share them, so changing cube size never uses more memory.

import * as THREE from '../vendor/three/three.module.js';

const BLOCK_WIDTH = 0.985;
const BLOCK_ROUNDING = 0.085;
export const STICKER_WIDTH = 0.82;
const STICKER_ROUNDING = 0.15;
const STICKER_HEIGHT = 0.012;
const STICKER_EDGE = 0.012;

/** A box whose corners are pulled in to a small ball, which rounds every edge. */
export function createBlockShape() {
  const shape = new THREE.BoxGeometry(BLOCK_WIDTH, BLOCK_WIDTH, BLOCK_WIDTH, 10, 10, 10);
  const { position, normal } = shape.attributes;
  const half = BLOCK_WIDTH / 2;
  const inner = half - BLOCK_ROUNDING;
  const point = new THREE.Vector3();
  const centre = new THREE.Vector3();

  for (let i = 0; i < position.count; i += 1) {
    point.fromBufferAttribute(position, i);
    for (const axis of ['x', 'y', 'z']) point[axis] = crowdNearEdges(point[axis], half, inner);
    centre.copy(point).clampScalar(-inner, inner);
    const outwards = point.sub(centre).normalize();
    normal.setXYZ(i, outwards.x, outwards.y, outwards.z);
    position.setXYZ(i, ...centre.addScaledVector(outwards, BLOCK_ROUNDING).toArray());
  }
  return shape;
}

// Flat areas need few points and curves need many, so we move points outwards.
function crowdNearEdges(value, half, inner) {
  const step = Math.round((Math.abs(value) / half) * 5); // 0 is the middle, 5 is the edge
  const places = [0, inner, inner + BLOCK_ROUNDING * 0.25, inner + BLOCK_ROUNDING * 0.5,
    inner + BLOCK_ROUNDING * 0.75, half];
  return Math.sign(value) * places[step];
}

/** A thin rounded tile. Its back sits at zero and it faces +z. */
export function createStickerShape() {
  const half = STICKER_WIDTH / 2 - STICKER_EDGE;
  const round = STICKER_ROUNDING;
  const outline = new THREE.Shape();
  outline.moveTo(-half + round, -half);
  outline.lineTo(half - round, -half);
  outline.absarc(half - round, -half + round, round, -Math.PI / 2, 0);
  outline.lineTo(half, half - round);
  outline.absarc(half - round, half - round, round, 0, Math.PI / 2);
  outline.lineTo(-half + round, half);
  outline.absarc(-half + round, half - round, round, Math.PI / 2, Math.PI);
  outline.lineTo(-half, -half + round);
  outline.absarc(-half + round, -half + round, round, Math.PI, Math.PI * 1.5);

  return new THREE.ExtrudeGeometry(outline, {
    depth: STICKER_HEIGHT, bevelEnabled: true, curveSegments: 8,
    bevelSize: STICKER_EDGE, bevelThickness: STICKER_EDGE, bevelSegments: 3,
  });
}

export const STICKER_DISTANCE = BLOCK_WIDTH / 2 - 0.002;
export const STICKER_TOP = STICKER_HEIGHT + STICKER_EDGE + 0.002; // Just above the sticker, for the texts of the Word Cube.
