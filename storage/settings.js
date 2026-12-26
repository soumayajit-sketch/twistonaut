// What she can change on the Settings screen, and what each starts as.

const SETTINGS = {
  theme: { start: 'classic' }, // An id from my-stuff/themes.js.
  signs: { start: 'none', options: ['none', 'shapes', 'letters'] }, // On the stickers, so nobody needs to see the colours.
  textSize: { start: 1, from: 1, to: 3 },
  speed: { start: 6, from: 1, to: 10 },
  soundVolume: { start: 7, from: 0, to: 10 },
  musicVolume: { start: 5, from: 0, to: 10 },
  musicOn: { start: false },
  showTimer: { start: true },
  timeSounds: { start: true }, // Near the end of a timed test.
  lessMovement: { start: false },
  lowGraphics: { start: false },
  realStickers: { start: false }, // On the card of a Word Cube level.
};

/** Keeps every saved setting that makes sense and uses the start value for the rest. */
export function readSettings(saved) {
  return Object.fromEntries(Object.entries(SETTINGS).map(([name, { start, from, to, options }]) => {
    const value = saved?.[name];
    const isRightKind = typeof value === typeof start;
    const isInRange = options ? options.includes(value) : typeof start !== 'number' || (value >= from && value <= to);
    return [name, isRightKind && isInRange ? value : start];
  }));
}
