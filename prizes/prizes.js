// Which badges and themes she has. Once she has one, she keeps it, even if a
// rule in my-stuff changes later.
//
// Saved as { badges: { id: when }, themes: { id: when } }.

import { badgeList } from './badge-list.js';
import { countTowards } from './needs.js';
import { themeList } from './theme-list.js';

export class Prizes {
  constructor(saved, { badges = badgeList.list, themes = themeList.list } = {}) {
    this.lists = { badges, themes };
    // An unknown id stays, because its badge may only be missing for a moment.
    const read = (kind) => Object.fromEntries(Object.entries(saved?.[kind] ?? {}).filter(([, when]) => Number.isFinite(when)));
    this.badges = read('badges');
    this.themes = read('themes');
  }

  hasBadge(id) {
    return this.badges[id] !== undefined;
  }

  /** A theme without a rule is open for everybody. */
  hasTheme({ id, needs }) {
    return !needs || this.themes[id] !== undefined;
  }

  /** Look at everything she did, and give her what she has earned. Returns only the new ones. */
  check(facts, now = Date.now()) {
    const fresh = {};
    for (const kind of ['badges', 'themes']) {
      fresh[kind] = this.lists[kind].filter(({ id, needs }) => needs && this[kind][id] === undefined && countTowards(needs, facts).isDone);
      for (const { id } of fresh[kind]) this[kind][id] = now;
    }
    return fresh;
  }

  /** Add the prizes of a backup. The first day she got one is the day that counts. */
  merge(other) {
    for (const kind of ['badges', 'themes']) {
      for (const [id, when] of Object.entries(other[kind])) this[kind][id] = Math.min(when, this[kind][id] ?? Infinity);
    }
  }

  toSaveData() {
    return { badges: this.badges, themes: this.themes };
  }
}
