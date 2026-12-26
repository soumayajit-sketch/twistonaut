// Dark or light ink, whichever is easier to read on a sticker.

const DARK = '#15131f';
const LIGHT = '#ffffff';
const LIGHT_INK_BELOW = 0.28; // 0 is black and 1 is white.

/** The lamps make a sticker a little darker than its own colour. */
export function inkFor(colour) {
  return lightness(colour) < LIGHT_INK_BELOW ? LIGHT : DARK;
}

function lightness(colour) {
  const parts = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16) / 255)
    .map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * parts[0] + 0.7152 * parts[1] + 0.0722 * parts[2];
}
