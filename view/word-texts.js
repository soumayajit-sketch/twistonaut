// Draws the texts for the Word Cube onto one big picture, with a small square
// for each box. There is only one such picture, and it is used again for every
// puzzle, so memory never grows.

import * as THREE from '../vendor/three/three.module.js';
import { FACE_NAMES } from '../engine/faces.js';
import { inkFor } from './ink.js';
import { drawShape } from './signs.js';

const WIDTH = 2560; // Sharp, also on a large screen.
const COLUMNS = { 3: 8, 4: 10 }; // The boxes of a 4x4 look smaller, so smaller squares are sharp enough.
const WIDEST = 0.9; // How much of a box a text may fill.
const LETTER_SIZE = 0.72;
const WORD_SIZE = { from: 0.2, to: 0.34 }; // Never smaller than this, so every word is easy to read.
const SIGN = { size: 0.13, place: 0.12 }; // A small shape in the corner of a box.
const font = (size) => `600 ${size}px Lexend, "Trebuchet MS", sans-serif`;

/** Where the text of one box is in the picture. All numbers are parts of the whole picture, from 0 to 1. */
export function squareOf(place, size) {
  const columns = COLUMNS[size];
  return { x: (place % columns) / columns, y: Math.floor(place / columns) / columns, width: 1 / columns };
}

export class WordTexts {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = WIDTH;
    this.canvas.height = WIDTH;
    this.pen = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8; // Keeps text sharp on the sides we see at an angle.
  }

  /**
   * `colours` are the sticker colours of the theme. With `isReal` a line shows
   * which way is up. With `hasSigns` each box also gets the shape of its side.
   */
  async draw(...what) {
    this.latest = what;
    this.drawAll(...what);
    if (document.fonts.check(font(100))) return;
    await document.fonts.load(font(100)); // The first time, our letters may still be on their way.
    this.drawAll(...this.latest);
  }

  drawAll(boxes, colours, isReal, hasSigns) {
    this.pen.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.pen.textAlign = 'center';
    this.pen.textBaseline = 'alphabetic';
    const size = Math.sqrt(boxes.length / 6);
    boxes.forEach((text, i) => {
      const side = FACE_NAMES[Math.floor(i / size ** 2)];
      const place = squareOf(i, size);
      this.pen.fillStyle = inkFor(colours[side]);
      if (text) this.drawText(text, place, isReal);
      if (hasSigns) this.drawSign(side, place);
    });
    this.texture.needsUpdate = true;
  }

  drawSign(side, { x, y, width }) {
    const at = (start) => (start + width * SIGN.place) * WIDTH;
    drawShape(this.pen, side, at(x), at(y), width * WIDTH * SIGN.size);
  }

  drawText(text, place, isReal) {
    const { pen } = this;
    const square = place.width * WIDTH;
    const [x, y] = [place.x * WIDTH + square / 2, place.y * WIDTH + square / 2];
    const size = sizeFor(pen, text, square);
    pen.font = font(size);
    // Capital letters stand on the line, so the middle of a capital goes to the middle of the box.
    const middle = y + size * 0.35;
    pen.fillText(text, x, middle);
    if (!isReal) return;
    const width = Math.max(square * 0.24, pen.measureText(text).width * 0.8);
    pen.fillRect(x - width / 2, Math.min(middle + size * 0.3, y + square * 0.43), width, square * 0.035);
  }
}

function sizeFor(pen, text, square) {
  if ([...text].length === 1) return square * LETTER_SIZE;
  pen.font = font(100);
  const size = (100 * square * WIDEST) / pen.measureText(text).width;
  return Math.min(square * WORD_SIZE.to, Math.max(square * WORD_SIZE.from, size));
}
