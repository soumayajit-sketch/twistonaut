// All the game's sounds. They are made by the computer as they play, so there
// are no sound files to load.

import { tuneList } from '../builder/tune-list.js';
import { pickRandom } from '../engine/random.js';
import { Music } from './music.js';
import { noteToFrequency } from './notes.js';

const NOTE_LENGTH = 0.13; // seconds

export class SoundBox {
  constructor() {
    this.context = null;
    this.settings = { soundVolume: 0, musicVolume: 0, musicOn: false };
    this.isAsleep = false;
  }

  /** Browsers allow sound only after a click or key press, so we wait for one. */
  wakeOnFirstTouch() {
    const wake = () => {
      this.wake();
      for (const kind of ['pointerup', 'keydown']) window.removeEventListener(kind, wake, true);
    };
    for (const kind of ['pointerup', 'keydown']) window.addEventListener(kind, wake, true);
  }

  wake() {
    if (this.context || !window.AudioContext) return;
    this.context = new AudioContext();
    this.effects = this.createVolume();
    this.musicVolume = this.createVolume();
    this.music = new Music(this.context, this.musicVolume);
    this.noise = createNoise(this.context);
    this.useSettings(this.settings);
  }

  createVolume() {
    const volume = this.context.createGain();
    volume.gain.value = 0;
    volume.connect(this.context.destination);
    return volume;
  }

  useSettings(settings) {
    this.settings = settings;
    if (!this.context) return;
    const now = this.context.currentTime;
    this.effects.gain.setTargetAtTime(loudness(settings.soundVolume), now, 0.02);
    this.musicVolume.gain.setTargetAtTime(settings.musicOn ? loudness(settings.musicVolume) * 0.5 : 0, now, 0.4);
    if (settings.musicOn && !this.isAsleep) this.music.start();
    else this.music.stop();
  }

  /** Be silent while the tab is hidden. */
  setAsleep(isAsleep) {
    this.isAsleep = isAsleep;
    if (!this.context) return;
    if (isAsleep) this.context.suspend();
    else this.context.resume();
    this.useSettings(this.settings);
  }

  /** A soft click. Each one is a little different, as on a real cube. */
  turn({ isQuiet = false } = {}) {
    if (!this.context || this.settings.soundVolume === 0) return;
    const { context } = this;
    const now = context.currentTime;
    const strength = (isQuiet ? 0.25 : 0.6) * (0.85 + Math.random() * 0.3);
    const pitch = 0.9 + Math.random() * 0.2;

    const click = context.createBufferSource();
    click.buffer = this.noise;
    click.playbackRate.value = pitch;
    const tone = context.createBiquadFilter();
    tone.type = 'bandpass';
    tone.frequency.value = 2100 * pitch;
    tone.Q.value = 1.1;
    click.connect(tone).connect(this.createFade(now, strength, 0.035));
    click.start(now, Math.random() * 0.4, 0.06);

    const knock = context.createOscillator();
    knock.frequency.setValueAtTime(230 * pitch, now);
    knock.frequency.exponentialRampToValueAtTime(110 * pitch, now + 0.05);
    knock.connect(this.createFade(now, strength * 0.5, 0.06));
    knock.start(now);
    knock.stop(now + 0.1);
  }

  solved() {
    this.playTune(pickRandom(tuneList.list));
  }

  /** `notes` are written like those in my-stuff/sounds.js. */
  playTune({ notes }) {
    if (!this.context) return;
    let time = this.context.currentTime + 0.05;
    for (const [note, length] of notes) {
      this.playBell(noteToFrequency(note), time, length * NOTE_LENGTH + 0.35);
      time += length * NOTE_LENGTH;
    }
  }

  /** Two quick notes, for a word she has found. */
  found() {
    if (!this.context) return;
    const now = this.context.currentTime + 0.02;
    ['E5', 'B5'].forEach((note, i) => this.playBell(noteToFrequency(note), now + i * NOTE_LENGTH, 0.45));
  }

  /** One low, soft note: a timed test is nearly over. */
  nearly() {
    this.playSoft(['G4']);
  }

  /** Two soft notes going down: the time is up. */
  timeUp() {
    this.playSoft(['G4', 'E4']);
  }

  playSoft(notes) {
    if (!this.context) return;
    const now = this.context.currentTime + 0.02;
    notes.forEach((note, i) => this.playBell(noteToFrequency(note), now + i * NOTE_LENGTH * 2, 0.7));
  }

  playBell(frequency, time, seconds) {
    for (const [multiple, strength] of [[1, 0.28], [2, 0.09], [3, 0.03]]) {
      const bell = this.context.createOscillator();
      bell.type = 'sine';
      bell.frequency.value = frequency * multiple;
      bell.connect(this.createFade(time, strength, seconds / multiple));
      bell.start(time);
      bell.stop(time + seconds + 0.1);
    }
  }

  /** Quickly loud, then gently silent. */
  createFade(time, strength, seconds) {
    const fade = this.context.createGain();
    fade.gain.setValueAtTime(0.0001, time);
    fade.gain.exponentialRampToValueAtTime(strength, time + 0.004);
    fade.gain.exponentialRampToValueAtTime(0.0001, time + 0.004 + seconds);
    fade.connect(this.effects);
    return fade;
  }
}

// Ears notice quiet changes more than loud ones, so we square the number.
function loudness(volume) {
  return (volume / 10) ** 2;
}

function createNoise(context) {
  const noise = context.createBuffer(1, context.sampleRate / 2, context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
  return noise;
}
