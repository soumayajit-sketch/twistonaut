// Gentle space music that makes itself up as it goes. It uses five notes that
// always sound nice together, so it can never play a sour one.

import { noteToFrequency } from './notes.js';

const CHORDS = [['C3', 'G3', 'E4'], ['A2', 'E3', 'C4'], ['F2', 'C3', 'A3'], ['G2', 'D3', 'B3']];
const MELODY = ['C5', 'D5', 'E5', 'G5', 'A5'];
const CHORD_SECONDS = 8;
const LOOK_AHEAD = 2;

export class Music {
  constructor(context, output) {
    this.context = context;
    this.output = output;
    this.timer = null;
    this.chordNumber = 0;
    this.nextTime = 0;
  }

  start() {
    if (this.timer) return;
    this.nextTime = Math.max(this.nextTime, this.context.currentTime + 0.1);
    this.planAhead();
    this.timer = setInterval(() => this.planAhead(), 500);
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
  }

  // Timers can be late, so notes are booked a little before they are needed.
  planAhead() {
    while (this.nextTime < this.context.currentTime + LOOK_AHEAD) {
      this.playChord(CHORDS[this.chordNumber % CHORDS.length], this.nextTime);
      this.chordNumber += 1;
      this.nextTime += CHORD_SECONDS;
    }
  }

  playChord(notes, time) {
    for (const note of notes) this.playSoftly(note, time, CHORD_SECONDS + 3, 0.11, 3);
    for (let beat = 0; beat < CHORD_SECONDS; beat += 1) {
      if (Math.random() < 0.45) continue;
      const note = MELODY[Math.floor(Math.random() * MELODY.length)];
      this.playSoftly(note, time + beat + Math.random() * 0.06, 2.6, 0.055, 0.06);
    }
  }

  playSoftly(note, time, seconds, strength, rise) {
    const { context } = this;
    const voice = context.createOscillator();
    voice.type = 'triangle';
    voice.frequency.value = noteToFrequency(note);
    voice.detune.value = Math.random() * 8 - 4;
    const fade = context.createGain();
    fade.gain.setValueAtTime(0, time);
    fade.gain.linearRampToValueAtTime(strength, time + rise);
    fade.gain.linearRampToValueAtTime(0, time + seconds);
    voice.connect(fade).connect(this.output);
    voice.start(time);
    voice.stop(time + seconds);
  }
}
