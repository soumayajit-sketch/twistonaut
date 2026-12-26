// Draws whatever the engine's cube says. It never decides where a piece goes.
//
// One piece is 1 wide here. The engine's positions are doubled, so we halve them.

import * as THREE from '../vendor/three/three.module.js';
import { AXIS_NUMBER, FACES } from '../engine/faces.js';
import { layerNumbers } from '../engine/move.js';
import { STICKER_DISTANCE, createBlockShape, createStickerShape } from './piece-shapes.js';
import { WordLayer } from './word-layer.js';

export const CUBE_WIDTH = 3;
const SECONDS_TO_FADE = 0.15;
const SHINE_TIME = 1600; // One slow breath of light, in milliseconds.

export class CubeView {
  constructor(materials) {
    this.materials = materials;
    this.object = new THREE.Group();
    this.turningLayer = new THREE.Group();
    this.object.add(this.turningLayer);
    this.blockShape = createBlockShape();
    this.stickerShape = createStickerShape();
    this.pieces = [];
    this.size = 0;
    this.highlight = null; // { isChosen, set }
    this.shineTime = 0;
    this.wordLayer = new WordLayer(materials);
  }

  /** Put every piece exactly where the engine says it is. */
  showCube(cube) {
    if (cube.size !== this.size) this.build(cube);
    cube.pieces.forEach((piece, i) => this.placePiece(this.pieces[i], piece.position, piece.orientation));
    for (const filler of this.fillers) this.placePiece(filler, filler.position, null);
    this.showHighlight();
  }

  build(cube) {
    this.size = cube.size;
    for (const { object } of [...this.pieces, ...(this.fillers ?? [])]) object.removeFromParent();
    this.pieces = cube.pieces.map((piece) => ({ ...this.createPiece(piece.stickers), id: piece.id }));
    this.fillers = hiddenPlaces(cube.size).map((position) => ({ ...this.createPiece([]), position }));
    this.object.scale.setScalar(CUBE_WIDTH / cube.size);
    this.wordLayer.words = null; // The pieces are new, so the texts must move to them.
    this.showFittingWords();
  }

  createPiece(stickers) {
    const object = new THREE.Group();
    object.add(this.createPart(this.blockShape, 'body'));
    for (const face of stickers) {
      const sticker = this.createPart(this.stickerShape, face);
      const outwards = new THREE.Vector3(...FACES[face].normal);
      sticker.position.copy(outwards).multiplyScalar(STICKER_DISTANCE);
      sticker.quaternion.setFromRotationMatrix(standUp(FACES[face])); // So that signs begin the right way up.
      object.add(sticker);
    }
    return { object, position: null };
  }

  createPart(shape, name) {
    const part = new THREE.Mesh(shape, this.materials.bright[name]);
    part.name = name;
    part.castShadow = name === 'body';
    part.receiveShadow = true;
    return part;
  }

  placePiece(view, position, orientation) {
    view.position = position;
    view.orientation = orientation;
    this.object.add(view.object);
    view.object.position.set(...position).multiplyScalar(0.5);
    view.object.quaternion.identity();
    if (orientation) view.object.quaternion.setFromRotationMatrix(toMatrix(orientation));
  }

  /** Pick up the pieces of some layers, ready to turn them. */
  holdLayers({ axis, layers }) {
    this.turningLayer.quaternion.identity();
    this.heldAxis = new THREE.Vector3(...[0, 1, 2].map((i) => (i === AXIS_NUMBER[axis] ? 1 : 0)));
    for (const view of [...this.pieces, ...this.fillers]) {
      if (isInLayers(view, axis, layers)) this.turningLayer.add(view.object);
    }
  }

  turnHeldLayers(angle) {
    this.turningLayer.quaternion.setFromAxisAngle(this.heldAxis, angle);
  }

  /** Put texts on the boxes of a 3x3 or 4x4: { boxes, isReal }. Pass null to take them off. */
  showWords(words) {
    this.words = words;
    this.showFittingWords();
    this.showHighlight();
  }

  /** `theme` is one from my-stuff/themes.js. */
  useTheme(theme, signs) {
    this.materials.setTheme(theme, signs);
    this.wordLayer.words = null; // The ink of the texts belongs to the colours.
    this.showFittingWords();
    this.showHighlight();
  }

  /** The texts and the cube may arrive one after the other, so they wait for the right cube size. */
  showFittingWords() {
    const fits = this.words && this.words.boxes.length === 6 * this.size * this.size;
    this.wordLayer.show(fits ? this.words : null, this.pieces);
  }

  /** Make these layers stand out by dimming the others. Pass null to stop. */
  pointOut(turn) {
    this.setHighlight(turn && { isChosen: (view) => isInLayers(view, turn.axis, turn.layers), set: 'bright' });
  }

  /** Make these pieces shine and dim the others. */
  shine(pieceIds) {
    this.setHighlight({ isChosen: ({ id }) => pieceIds.includes(id), set: 'shining' });
  }

  setHighlight(highlight) {
    this.highlight = highlight;
    if (highlight) this.showHighlight();
    // Shining pieces go back to normal at once. The dimmed ones fade back.
    else for (const view of this.pieces) if (this.isShining(view)) this.paint(view, this.materials.bright);
  }

  showHighlight() {
    if (!this.highlight) return;
    const { isChosen, set } = this.highlight;
    for (const view of [...this.pieces, ...this.fillers]) {
      this.paint(view, isChosen(view) ? this.materials[set] : this.materials.quiet);
    }
  }

  isShining(view) {
    return view.object.children[0].material === this.materials.shining.body;
  }

  paint(view, set) {
    for (const part of view.object.children) {
      if (part.name) part.material = set[part.name];
      else part.children[0].material = set.words; // The holder of a text: see word-layer.js.
    }
  }

  update(milliseconds) {
    if (this.names) this.wordLayer.update(milliseconds, this.names(), this.isStill);
    this.shineTime += milliseconds;
    if (this.highlight?.set === 'shining') {
      const breath = this.isStill ? 0.6 : 0.5 - 0.5 * Math.cos((this.shineTime / SHINE_TIME) * Math.PI * 2);
      this.materials.setShine(breath);
    }
    const goal = this.highlight ? 1 : 0;
    const now = this.materials.quietness;
    if (now === goal) return;
    const step = milliseconds / 1000 / SECONDS_TO_FADE;
    this.materials.setQuietness(goal > now ? Math.min(1, now + step) : Math.max(0, now - step));
  }
}

function standUp({ right, up, normal }) {
  return new THREE.Matrix4().makeBasis(...[right, up, normal].map((each) => new THREE.Vector3(...each)));
}

function isInLayers(view, axis, layers) {
  return layers.includes(view.position[AXIS_NUMBER[axis]]);
}

// Places inside the cube that the engine leaves out, because they have no
// stickers. We draw plain blocks there so the cube looks solid during a turn.
function hiddenPlaces(size) {
  const inside = layerNumbers(size).slice(1, -1);
  return inside.flatMap((x) => inside.flatMap((y) => inside.map((z) => [x, y, z])));
}

function toMatrix([a, b, c]) {
  return new THREE.Matrix4().set(...a, 0, ...b, 0, ...c, 0, 0, 0, 0, 1);
}
