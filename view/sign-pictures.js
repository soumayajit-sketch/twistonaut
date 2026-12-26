// The stickers with a sign on them: six small pictures, one for each side.
// They are made once and drawn again when the theme changes.

import * as THREE from '../vendor/three/three.module.js';
import { inkFor } from './ink.js';
import { drawLetter, drawShape, lettersFor, waitForLetters } from './signs.js';

const WIDTH = 256;
const SIZE = { shapes: 0.4, letters: 0.56 }; // Parts of the picture.

export class SignPictures {
  constructor() {
    this.textures = {};
    for (const side of ['U', 'R', 'F', 'D', 'L', 'B']) {
      const canvas = document.createElement('canvas');
      canvas.width = WIDTH;
      canvas.height = WIDTH;
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      texture.offset.set(0.5, 0.5); // The middle of a sticker is at zero.
      this.textures[side] = texture;
    }
  }

  async draw(theme, signs) {
    this.latest = theme;
    this.drawAll(theme, signs);
    if (signs !== 'letters') return;
    await waitForLetters();
    if (this.latest === theme) this.drawAll(theme, signs);
  }

  drawAll(theme, signs) {
    const letters = lettersFor(theme);
    const [middle, size] = [WIDTH / 2, WIDTH * SIZE[signs]];
    for (const [side, texture] of Object.entries(this.textures)) {
      const pen = texture.image.getContext('2d');
      pen.fillStyle = theme.stickers[side];
      pen.fillRect(0, 0, WIDTH, WIDTH);
      pen.fillStyle = inkFor(theme.stickers[side]);
      if (signs === 'letters') drawLetter(pen, letters[side], middle, middle, size);
      else drawShape(pen, side, middle, middle, size);
      texture.needsUpdate = true;
    }
  }
}
