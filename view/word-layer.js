// The texts on the boxes of the Word Cube. Each text sits on its sticker and
// moves with it. After a turn it stands up straight again, so she never has to
// read sideways. With "Real stickers" it stays as the turn left it.

import * as THREE from '../vendor/three/three.module.js';
import { Cube } from '../engine/cube.js';
import { FACES } from '../engine/faces.js';
import { placeOf } from '../words/boxes.js';
import { easeInOut } from './easing.js';
import { STICKER_DISTANCE, STICKER_TOP, STICKER_WIDTH } from './piece-shapes.js';
import { quartersToStandUp } from './upright.js';
import { WordTexts, squareOf } from './word-texts.js';

const STAND_UP_TIME = 170;
const PULSE_TIME = 700;
const QUARTER = Math.PI / 2;

export class WordLayer {
  constructor(materials) {
    this.materials = materials;
    this.words = null; // { boxes, isReal } while words are on the cube.
    this.labels = [];
    this.sets = {}; // The labels for each cube size, made when they are needed for the first time.
    this.pulse = null;
  }

  /** `views` are the pieces of the cube view. Pass null for a cube without words. */
  show(words, views) {
    this.materials.setWordsShown(Boolean(words));
    if (words === this.words) return;
    this.words = words;
    for (const { mesh } of this.labels) mesh.visible = false;
    if (!words) return;
    const size = Math.sqrt(words.boxes.length / 6);
    this.texts ??= new WordTexts();
    this.materials.useWords(this.texts.texture);
    this.texts.draw(words.boxes, this.materials.colours, words.isReal, this.materials.signs !== 'none');
    this.labels = this.sets[size] ??= createLabels(this.materials, size);
    for (const label of this.labels) {
      const view = views[label.pieceId];
      label.view = view;
      label.mesh.visible = this.materials.signs !== 'none' || Boolean(words.boxes[label.place]);
      label.holder.add(label.mesh);
      view.object.add(label.holder);
    }
    this.names = null; // Stand up at once, without moving.
  }

  /** The texts of these pieces grow for a moment, because she has just found a word. */
  celebrate(pieceIds) {
    this.pulse = { pieceIds, time: 0 };
  }

  /** `names` says how she looks at the cube. Call this on every frame. */
  update(milliseconds, names, isStill) {
    if (!this.words) return;
    const isNew = this.names === null;
    this.names = names;
    for (const label of this.labels) {
      const goal = this.words.isReal ? 0 : quartersToStandUp(label.home, label.view.orientation, names) * QUARTER;
      if (goal !== label.goal) Object.assign(label, { from: label.angle, goal, time: 0 });
      if (isNew || isStill) label.time = STAND_UP_TIME;
      if (label.time < STAND_UP_TIME || isNew) this.standUp(label, milliseconds);
      else if (label.angle !== label.goal) this.standUp(label, STAND_UP_TIME);
    }
    if (this.pulse) this.showPulse(milliseconds, isStill);
  }

  standUp(label, milliseconds) {
    label.time = Math.min(STAND_UP_TIME, label.time + milliseconds);
    // Always the short way round.
    const way = Math.atan2(Math.sin(label.goal - label.from), Math.cos(label.goal - label.from));
    label.angle = label.time === STAND_UP_TIME ? label.goal : label.from + way * easeInOut(label.time / STAND_UP_TIME);
    label.mesh.rotation.z = label.angle;
  }

  showPulse(milliseconds, isStill) {
    const { pulse } = this;
    pulse.time += milliseconds;
    const isOver = pulse.time >= PULSE_TIME;
    const size = isOver || isStill ? 1 : 1 + 0.3 * Math.sin((pulse.time / PULSE_TIME) * Math.PI);
    for (const { pieceId, mesh } of this.labels) if (pulse.pieceIds.includes(pieceId)) mesh.scale.setScalar(size);
    if (isOver) this.pulse = null;
  }
}

/** One small square for each box. They are made once and used for every puzzle. */
function createLabels(materials, size) {
  return new Cube(size).pieces.flatMap(({ id: pieceId, stickers }) => stickers.map((home) => {
    const place = placeOf(pieceId, home, size);
    const shape = createSquare(squareOf(place, size));
    const mesh = new THREE.Mesh(shape, materials.bright.words);
    mesh.name = 'words';
    const holder = new THREE.Group(); // Lies on the sticker. The mesh inside it only turns.
    const { right, up, normal } = FACES[home];
    holder.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(...[right, up, normal].map((each) => new THREE.Vector3(...each))));
    holder.position.set(...normal).multiplyScalar(STICKER_DISTANCE + STICKER_TOP);
    return { pieceId, home, place, mesh, holder, angle: 0, from: 0, goal: 0, time: STAND_UP_TIME, view: null };
  }));
}

function createSquare({ x, y, width }) {
  const shape = new THREE.PlaneGeometry(STICKER_WIDTH, STICKER_WIDTH);
  const { uv } = shape.attributes;
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, x + uv.getX(i) * width, 1 - y - (1 - uv.getY(i)) * width);
  return shape;
}
