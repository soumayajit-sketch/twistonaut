// A sign for each side of the cube, so that nobody needs to see the colours.
// She can choose shapes or letters. The letters come from Zib's colour words.
//
// Zib also says the shape after the colour, such as "white ●".

export const SHAPES = { U: '●', D: '▲', F: '■', B: '◆', R: '✚', L: '★' };
const SIDES = Object.keys(SHAPES);
const font = (size) => `700 ${size}px Lexend, "Trebuchet MS", sans-serif`;

/** One letter for each side: the first letter of its word that no other side has. */
export function lettersFor({ words }) {
  const letters = {};
  for (const side of SIDES) {
    const isFree = (letter) => /\p{L}/u.test(letter) && !Object.values(letters).includes(letter);
    letters[side] = [...words[side].toUpperCase()].find(isFree) ?? [...'ABCDEFGHIJ'].find(isFree);
  }
  return letters;
}

/** The theme with the words that Zib should use. `signs` is 'none', 'shapes' or 'letters'. */
export function themeWithSigns(theme, signs) {
  if (signs !== 'shapes') return theme;
  return { ...theme, words: Object.fromEntries(SIDES.map((side) => [side, `${theme.words[side]} ${SHAPES[side]}`])) };
}

/** Draws a shape around the point (x, y). `size` is its width. */
export function drawShape(pen, side, x, y, size) {
  const r = size / 2;
  const corners = {
    D: [[0, -r], [r, r * 0.78], [-r, r * 0.78]],
    F: [[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]) => [a * 0.82, b * 0.82]),
    B: [[0, -r], [r * 0.78, 0], [0, r], [-r * 0.78, 0]],
    R: plus(r, r * 0.36),
    L: star(r),
  }[side];
  pen.beginPath();
  if (corners) corners.forEach(([a, b]) => pen.lineTo(x + a, y + b));
  else pen.arc(x, y, r * 0.88, 0, Math.PI * 2);
  pen.closePath();
  pen.fill();
}

export function drawLetter(pen, letter, x, y, size) {
  pen.font = font(size);
  pen.textAlign = 'center';
  pen.textBaseline = 'alphabetic';
  pen.fillText(letter, x, y + size * 0.35);
}

/** Resolves when our letters can be drawn. */
export async function waitForLetters() {
  if (!document.fonts.check(font(100))) await document.fonts.load(font(100));
}

const plus = (r, t) => [[-t, -r], [t, -r], [t, -t], [r, -t], [r, t], [t, t], [t, r], [-t, r], [-t, t], [-r, t], [-r, -t], [-t, -t]];
const star = (r) => Array.from({ length: 10 }, (_, i) => {
  const length = i % 2 === 0 ? r * 1.08 : r * 0.46;
  return [length * Math.sin((i * Math.PI) / 5), -length * Math.cos((i * Math.PI) / 5)];
});
