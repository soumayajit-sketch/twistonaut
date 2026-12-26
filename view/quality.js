// How detailed the picture is, and when to make it simpler to keep turns smooth.

export const QUALITY = {
  high: { sharpness: 2, shadows: true, clearCoat: true, stars: 1 },
  medium: { sharpness: 1.25, shadows: true, clearCoat: false, stars: 0.7 },
  low: { sharpness: 1, shadows: false, clearCoat: false, stars: 0.4 },
};

const NEXT_LOWER = { high: 'medium', medium: 'low' };
const FRAMES_TO_CHECK = 60;
const TOO_SLOW = 1000 / 45;
const TAB_WAS_HIDDEN = 250;

export class QualityWatcher {
  constructor() {
    this.startAgain();
  }

  startAgain() {
    this.frames = 0;
    this.total = 0;
    this.slowChecks = 0;
  }

  /** Give it each frame's time. It returns a lower quality when one is needed, or null. */
  check(milliseconds, quality) {
    if (milliseconds > TAB_WAS_HIDDEN) return null;
    this.frames += 1;
    this.total += milliseconds;
    if (this.frames < FRAMES_TO_CHECK) return null;

    const isSlow = this.total / this.frames > TOO_SLOW;
    this.slowChecks = isSlow ? this.slowChecks + 1 : 0;
    this.frames = 0;
    this.total = 0;
    // One slow moment is normal, for example while the page loads. Two in a row is not.
    if (this.slowChecks < 2 || !NEXT_LOWER[quality]) return null;
    this.startAgain();
    return NEXT_LOWER[quality];
  }
}
