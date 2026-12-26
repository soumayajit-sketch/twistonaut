// Keeps the save in this browser. Nothing is ever sent anywhere.
//
// There are two copies. "backup" is the save as it was when the game last
// opened well, in case the main one gets damaged.

import { readSave, upgradeSave } from './save-format.js';

const MAIN = 'twistonaut-save';
const BACKUP = 'twistonaut-save-backup';
const DAMAGED = 'twistonaut-save-damaged';

export class SaveStore {
  /** `savedAs` keeps the saves of different players apart. See players.js. */
  constructor(box = findBrowserStorage(), savedAs = '') {
    this.box = box;
    this.savedAs = savedAs;
    this.isClosed = false;
  }

  /** Returns { settings, size, puzzles, damagedSizes, usedBackup }. It never throws. */
  load() {
    const main = this.readCopy(MAIN);
    if (main.save) {
      const result = readSave(main.save);
      if (result.damagedSizes.length === 0) this.write(BACKUP, main.text);
      else this.keepDamaged(main.text);
      return { ...result, usedBackup: false };
    }
    if (main.text) this.keepDamaged(main.text);
    const backup = this.readCopy(BACKUP);
    return { ...readSave(backup.save), usedBackup: Boolean(main.text) };
  }

  /** Returns false if the browser would not save. */
  save(data) {
    return this.isClosed || this.write(MAIN, JSON.stringify(data));
  }

  /** Put a save from a file in place, and stop autosave from covering it before the restart. */
  replaceWith(data) {
    const worked = this.save(data);
    this.isClosed = worked;
    return worked;
  }

  // We never throw a damaged save away, because a later version of the game
  // might be able to rescue it.
  keepDamaged(text) {
    this.write(DAMAGED, text);
  }

  readCopy(name) {
    let text = null;
    try {
      text = this.box?.getItem(name + this.savedAs) ?? null;
      return { text, save: text && upgradeSave(JSON.parse(text)) };
    } catch {
      return { text, save: null };
    }
  }

  write(name, text) {
    try {
      if (!this.box) return false;
      this.box.setItem(name + this.savedAs, text);
      return true;
    } catch {
      return false; // The browser's storage is full or switched off.
    }
  }
}

export function findBrowserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
