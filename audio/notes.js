// Turns note names into sound waves per second. A4 is 440 by agreement.

const STEPS_ABOVE_C = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function noteToFrequency(name) {
  const match = /^([A-G])(#?)(\d)$/.exec(name);
  if (!match) throw new Error(`"${name}" is not a note I know. Try something like C5 or F#4.`);
  const [, letter, sharp, octave] = match;
  const step = STEPS_ABOVE_C[letter] + (sharp ? 1 : 0) + (Number(octave) + 1) * 12;
  return 440 * 2 ** ((step - 69) / 12);
}
