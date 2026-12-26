// A move is a small plain object:
//
//   { axis: 'x', layers: [2], direction: -1, turns: 1 }
//
//   axis       which line the layers spin around: 'x', 'y' or 'z'
//   layers     which layers turn, from -(size-1) to size-1 in steps of 2
//   direction  +1 or -1. +1 is anticlockwise seen from the plus end of the axis
//   turns      1 for a quarter turn, 2 for a half turn

/** All layer numbers for a cube. Size 3 gives [-2, 0, 2], size 4 gives [-3, -1, 1, 3]. */
export function layerNumbers(size) {
  return Array.from({ length: size }, (_, i) => 2 * i - (size - 1));
}

/** Build a move, checking that a real cube could do it. */
export function createMove(size, { axis, layers, direction, turns = 1 }) {
  const sorted = [...layers].sort((a, b) => a - b);
  const allLayers = layerNumbers(size);
  const sideBySide = sorted.every((layer, i) => i === 0 || layer - sorted[i - 1] === 2);

  if (!['x', 'y', 'z'].includes(axis)) throw new Error(`A move's axis must be x, y or z, not "${axis}".`);
  if (sorted.length === 0) throw new Error('A move needs at least one layer to turn.');
  if (!sorted.every((layer) => allLayers.includes(layer))) {
    throw new Error(`A size ${size} cube only has layers ${allLayers.join(', ')}.`);
  }
  if (!sideBySide) throw new Error('Layers that turn together must be next to each other.');
  if (direction !== 1 && direction !== -1) throw new Error('A move\'s direction must be 1 or -1.');
  if (turns !== 1 && turns !== 2) throw new Error('A move must be 1 or 2 quarter turns.');

  return { axis, layers: sorted, direction, turns };
}

/** The move that exactly undoes this one. */
export function invertMove(move) {
  return { ...move, layers: [...move.layers], direction: -move.direction };
}

/** To undo a list of moves, undo the last one first. */
export function invertMoves(moves) {
  return [...moves].reverse().map(invertMove);
}

/** How many quarter turns it is, from 1 to 3, going the +1 way. */
export function quartersOf(move) {
  return (move.direction * move.turns + 4) % 4;
}

export function isSameLayer(a, b) {
  return a.axis === b.axis && String(a.layers) === String(b.layers);
}

/** Two turns of the same layer as one turn, or null if they cancel out. */
export function joinMoves(a, b) {
  const quarters = (quartersOf(a) + quartersOf(b)) % 4;
  if (quarters === 0) return null;
  return { ...a, direction: quarters === 3 ? -1 : 1, turns: quarters === 2 ? 2 : 1 };
}

/**
 * The same turn after the whole cube has been turned. If she turns the cube to
 * the left in the middle of a sequence, the layer she needs has moved too.
 */
export function carryMove(move, whole) {
  const order = 'xyz';
  const from = order.indexOf(move.axis);
  const around = order.indexOf(whole.axis);
  if (from === around) return move;
  let [axis, sign] = [from, 1];
  for (let i = 0; i < quartersOf(whole); i += 1) {
    // Turning around z takes x to y, and y to minus x. The others follow the same pattern.
    const isFirst = axis === (around + 1) % 3;
    axis = 3 - around - axis;
    if (!isFirst) sign = -sign;
  }
  const layers = move.layers.map((layer) => (layer * sign) || 0).sort((a, b) => a - b);
  return { ...move, axis: order[axis], layers, direction: move.direction * sign };
}

/** Joins neighbours, so U U becomes U2 and R R' disappears. */
export function tidyMoves(moves) {
  const tidy = [];
  for (const move of moves) {
    const last = tidy.at(-1);
    if (!last || !isSameLayer(last, move)) tidy.push(move);
    else {
      tidy.pop();
      const joined = joinMoves(last, move);
      if (joined) tidy.push(joined);
    }
  }
  return tidy;
}

/** Joins two neighbour layers that turn the same way one after the other, so R 2R becomes Rw. */
export function joinLayers(moves) {
  const joined = [];
  for (const move of moves) {
    const last = joined.at(-1);
    const isBeside = last?.axis === move.axis && last.layers.length === 1 && move.layers.length === 1
      && Math.abs(last.layers[0] - move.layers[0]) === 2 && quartersOf(last) === quartersOf(move);
    if (isBeside) joined.splice(-1, 1, { ...last, layers: [...last.layers, ...move.layers].sort((a, b) => a - b) });
    else joined.push(move);
  }
  return joined;
}

/** True if the move turns the whole cube, so nothing gets mixed. */
export function isWholeCubeTurn(move, size) {
  return move.layers.length === size;
}

/** Only the layer turns, all written for the way the cube was held at the start. */
export function withoutWholeTurns(moves, size) {
  const back = []; // Turns that take the cube back to how it was held.
  const kept = [];
  for (const move of moves) {
    if (isWholeCubeTurn(move, size)) back.unshift(invertMove(move));
    else kept.push(back.reduce(carryMove, move));
  }
  return kept;
}
