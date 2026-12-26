// Shapes for movement. Each takes how far through we are, from 0 to 1.

/** Starts gently, ends gently, then goes a hair too far and settles back. */
export function turnWithSettle(t) {
  const arrival = 0.8;
  if (t < arrival) return easeInOut(t / arrival);
  return 1 + 0.012 * Math.sin(Math.PI * (t - arrival) / (1 - arrival));
}

export function easeInOut(t) {
  return t * t * (3 - 2 * t);
}

/** Starts at speed and slows down, for a layer she has just let go of. */
export function easeOut(t) {
  return 1 - (1 - t) ** 3;
}
