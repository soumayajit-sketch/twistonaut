// Random numbers that can be repeated.
//
// The same seed always gives the same numbers. That lets a daily puzzle be the
// same all day, and lets tests repeat exactly.

/** Returns a function that works like Math.random(). */
export function createRandom(seed) {
  let state = seed >>> 0;
  return () => {
    // This recipe is a well-known small generator called "mulberry32".
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickRandom(list, random = Math.random) {
  return list[Math.floor(random() * list.length)];
}
