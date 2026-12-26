// Which layers the move buttons and letter keys turn. She picks one of these
// with the 1, 2, 3 and 4 keys or the buttons above the moves.

const FACES = ['U', 'D', 'L', 'R', 'F', 'B'];
const OUTSIDE = { title: 'Outside', nameFor: (face) => face, moves: FACES };
const INNER = { title: 'Inner', nameFor: (face) => `2${face}`, moves: FACES.map((face) => `2${face}`) };
const WIDE = { title: 'Wide', nameFor: (face) => `${face}w`, moves: FACES.map((face) => `${face}w`) };
// On a 3x3 there is only one layer between two faces, so it gets its own names.
const MIDDLE = { title: 'Middle', nameFor: (face) => `2${face}`, moves: ['M', 'E', 'S'] };
const MIDDLE_OF_FIVE = { ...MIDDLE, nameFor: (face) => `3${face}` };

/**
 * Which layers follow her finger? Usually one. Two turn together when she has
 * chosen "Wide", or when she drags a layer of a wide turn that Zib's arrow shows.
 */
export function layersToDrag({ axis, layers: [layer] }, size, { arrow = null, isWide = false } = {}) {
  if (arrow?.axis === axis && arrow.layers.length < size && arrow.layers.includes(layer)) return arrow.layers;
  if (!isWide || layer === 0) return [layer];
  // The outside layer takes the one next to it along, and the other way round.
  const outside = Math.sign(layer) * (size - 1);
  return [outside, outside - 2 * Math.sign(layer)].sort((a, b) => a - b);
}

export function layerChoices(size) {
  if (size === 2) return [OUTSIDE];
  if (size === 3) return [OUTSIDE, MIDDLE, WIDE];
  return size === 5 ? [OUTSIDE, INNER, WIDE, MIDDLE_OF_FIVE] : [OUTSIDE, INNER, WIDE];
}
