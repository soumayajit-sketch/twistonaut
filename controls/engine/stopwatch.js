// Measures how long she has been playing. It compares clock times instead of
// counting frames, so it stays accurate on a slow computer.

export class Stopwatch {
  constructor(milliseconds = 0, now = () => performance.now()) {
    this.saved = milliseconds;
    this.now = now;
    this.startedAt = null;
  }

  get isRunning() {
    return this.startedAt !== null;
  }

  get milliseconds() {
    return this.saved + (this.isRunning ? this.now() - this.startedAt : 0);
  }

  start() {
    if (!this.isRunning) this.startedAt = this.now();
  }

  pause() {
    this.saved = this.milliseconds;
    this.startedAt = null;
  }
}

/** 65000 becomes "1:05". */
export function timeToText(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000);
  const twoDigits = (number) => String(number).padStart(2, '0');
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}:${twoDigits(seconds % 60)}`;
  return `${Math.floor(minutes / 60)}:${twoDigits(minutes % 60)}:${twoDigits(seconds % 60)}`;
}
