// The surfaces of the cube. There are three sets: "bright" for normal pieces,
// "quiet" for pieces that step back while others are being pointed out, and
// "shining" for the few pieces that Zib wants her to look at.

import * as THREE from '../vendor/three/three.module.js';
import { SignPictures } from './sign-pictures.js';

const QUIET_BRIGHTNESS = 0.22;
const LAMP = '#ffb84d';
const SIDES = ['U', 'R', 'F', 'D', 'L', 'B'];
const QUIET_WORDS = 0.6; // Texts that step back are still there, but faint.

export class CubeMaterials {
  constructor(theme, signs) {
    this.bright = createSet();
    this.quiet = createSet();
    this.shining = createSet();
    this.quietness = 0;
    this.setTheme(theme, signs);
  }

  /** `signs` is 'none', 'shapes' or 'letters': see signs.js. */
  setTheme(theme, signs = 'none') {
    this.colours = { body: theme.body, ...theme.stickers };
    this.signs = signs;
    if (signs !== 'none') {
      this.pictures ??= new SignPictures();
      this.pictures.draw(theme, signs);
    }
    this.showPaint();
  }

  /** On the Word Cube the texts need the space, so they bring small signs of their own. */
  setWordsShown(isShown) {
    if (this.hasWords === isShown) return;
    this.hasWords = isShown;
    this.showPaint();
  }

  showPaint() {
    const hasPictures = this.signs !== 'none' && !this.hasWords;
    // A picture brings its own colour, so the sticker under it is plain white.
    this.paints = Object.fromEntries(Object.entries(this.colours).map(([name, colour]) => (
      [name, hasPictures && name !== 'body' ? '#ffffff' : colour])));
    for (const set of [this.bright, this.quiet, this.shining]) {
      for (const side of SIDES) {
        const map = hasPictures ? this.pictures.textures[side] : null;
        if (Boolean(set[side].map) !== hasPictures) set[side].needsUpdate = true;
        set[side].map = map;
      }
    }
    for (const [name, paint] of Object.entries(this.paints)) {
      for (const set of [this.bright, this.shining]) set[name].color.set(paint);
    }
    this.setQuietness(this.quietness);
  }

  /** The texts of the Word Cube. Lamps and shadows do not change them, so they are always easy to read. */
  useWords(texture) {
    if (this.bright.words) return;
    for (const set of [this.bright, this.quiet, this.shining]) {
      set.words = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false });
    }
    this.setQuietness(this.quietness);
  }

  /** 0 makes quiet pieces look normal, 1 makes them dim. */
  setQuietness(amount) {
    this.quietness = amount;
    const brightness = 1 - amount * (1 - QUIET_BRIGHTNESS);
    for (const name of Object.keys(this.colours)) {
      this.quiet[name].color.set(this.paints[name]).multiplyScalar(brightness);
      this.quiet[name].envMapIntensity = brightness;
    }
    if (this.quiet.words) this.quiet.words.opacity = 1 - amount * (1 - QUIET_WORDS);
  }

  /** 0 is normal and 1 shines as if there were a lamp inside. */
  setGlow(amount) {
    for (const name of Object.keys(this.colours)) {
      const colour = name === 'body' ? LAMP : this.colours[name];
      this.bright[name].emissive.set(colour).multiplyScalar(amount * (name === 'body' ? 0.16 : 0.45));
    }
  }

  /** The same for the few shining pieces. Their edges light up too, so it does not depend on colour. */
  setShine(amount) {
    for (const name of Object.keys(this.colours)) {
      const colour = name === 'body' ? LAMP : this.colours[name];
      this.shining[name].emissive.set(colour).multiplyScalar(name === 'body' ? 0.25 + 0.6 * amount : 0.3 * amount);
    }
  }

  setClearCoat(isOn) {
    for (const set of [this.bright, this.quiet, this.shining]) {
      for (const [name, material] of Object.entries(set)) {
        if (name === 'words') continue;
        material.clearcoat = isOn ? (name === 'body' ? 0.5 : 0.9) : 0;
        material.needsUpdate = true;
      }
    }
  }
}

function createSet() {
  const set = { body: new THREE.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3 }) };
  for (const face of SIDES) {
    set[face] = new THREE.MeshPhysicalMaterial({ roughness: 0.38, clearcoat: 0.9, clearcoatRoughness: 0.14 });
  }
  return set;
}
