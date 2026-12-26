// Which levels she has finished, and when to offer something easier or harder.

const STRUGGLES_BEFORE_HELP = 2;
const FRESH = { stars: 0, struggles: 0, hasChallenge: false };

export class Progress {
  constructor(saved) {
    this.playAnything = saved?.playAnything === true;
    this.levels = {};
    for (const [id, level] of Object.entries(saved?.levels ?? {})) {
      const stars = [1, 2, 3].includes(level?.stars) ? level.stars : 0;
      const struggles = Number.isInteger(level?.struggles) && level.struggles > 0 ? level.struggles : 0;
      this.levels[id] = { stars, struggles, hasChallenge: level?.hasChallenge === true };
    }
  }

  of(id) {
    return this.levels[id] ?? FRESH;
  }

  isDone(id) {
    return this.of(id).stars > 0;
  }

  /** A level opens when the one before it is done, or when "Play anything" is on. */
  isOpen(levels, id) {
    const { opensAfter } = levels.find((level) => level.id === id);
    return this.playAnything || !opensAfter || this.isDone(id) || this.isDone(opensAfter);
  }

  /** What to play next. After World 2 there are two ways to go, so a world that she has begun comes first. */
  nextLevel(levels) {
    const waiting = levels.filter((level) => !this.isDone(level.id));
    const isBegun = ({ world }) => levels.some((level) => level.world === world && this.isDone(level.id));
    return waiting.find(isBegun) ?? waiting[0] ?? null;
  }

  /** Stars never go down, so trying again is always safe. */
  finish(id, stars, difficulty) {
    const before = this.of(id);
    const counts = difficulty !== 'easy'; // Practice puzzles are only for practice.
    this.levels[id] = {
      stars: counts ? Math.max(before.stars, stars) : before.stars,
      struggles: stars >= 2 ? 0 : before.struggles + 1,
      hasChallenge: before.hasChallenge || (difficulty === 'challenge' && stars > 0),
    };
  }

  /** She left after really trying. */
  gaveItATry(id) {
    const before = this.of(id);
    this.levels[id] = { ...before, struggles: before.struggles + 1 };
  }

  wantsEasier(id) {
    return this.of(id).struggles >= STRUGGLES_BEFORE_HELP;
  }

  toSaveData() {
    return { playAnything: this.playAnything, levels: this.levels };
  }
}
