// Keeps every game she has played, in the browser's own database (IndexedDB).
// It has room for many thousands of games. Nothing is ever sent anywhere.
//
// All games are also in `games`, oldest first, so the rest of the game never
// has to wait. If the browser has no database, the games stay until the page
// closes, and `isKept` is false.

import { readGameRecord } from '../coach/game-record.js';

const NAME = 'twistonaut-history';
const VERSION = 1; // Raise this when the database needs new parts, and add them in `prepare`.
const byTime = (a, b) => a.finishedAt - b.finishedAt;

export class HistoryStore {
  constructor(player) {
    this.player = player;
    this.games = [];
    this.damaged = 0;
    this.isKept = false;
  }

  /** Never throws. Damaged games are left out, but they stay in the database. */
  async load(database = null) {
    try {
      this.database = await openDatabase(database ?? globalThis.indexedDB); // A strict browser stops us right here.
      const rows = await this.ask('readonly', (table) => table.index('player').getAll(this.player));
      const games = rows.map(({ game }) => readGameRecord(game));
      const known = new Set(this.games.map(({ id }) => id)); // Finished while we were loading.
      this.damaged = games.filter((game) => game === null).length;
      const waiting = this.games;
      this.games = [...games.filter((game) => game && !known.has(game.id)), ...waiting].sort(byTime);
      this.isKept = true;
      for (const game of waiting) await this.keep(game);
    } catch (problem) {
      console.warn('This browser does not keep her games.', problem);
      this.isKept = false;
    }
  }

  /** Add a game, or many from a backup. A game that is already here is not added twice. */
  async add(...games) {
    const known = new Set(this.games.map(({ id }) => id));
    const fresh = games.filter(({ id }) => !known.has(id));
    this.games = [...this.games, ...fresh].sort(byTime);
    if (!this.isKept) return false;
    try {
      for (const game of fresh) await this.keep(game);
      return true;
    } catch (problem) {
      console.warn('A game could not be kept.', problem);
      return false;
    }
  }

  keep(game) {
    return this.ask('readwrite', (table) => table.put({ id: `${this.player}/${game.id}`, player: this.player, game }));
  }

  /** Do one thing in the database and wait until it is really written. */
  ask(mode, run) {
    return new Promise((resolve, reject) => {
      const work = this.database.transaction('games', mode);
      const request = run(work.objectStore('games'));
      work.oncomplete = () => resolve(request.result);
      work.onerror = () => reject(work.error);
      work.onabort = () => reject(work.error);
    });
  }
}

function openDatabase(database) {
  return new Promise((resolve, reject) => {
    if (!database) throw new Error('There is no database.');
    const request = database.open(NAME, VERSION);
    request.onupgradeneeded = ({ oldVersion }) => prepare(request.result, oldVersion);
    request.onsuccess = () => {
      // Another tab may bring a newer version. Then this one must let go.
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Another tab is using the database.'));
  });
}

// Each new version only adds something. Never delete a table here.
function prepare(database, oldVersion) {
  if (oldVersion < 1) {
    database.createObjectStore('games', { keyPath: 'id' }).createIndex('player', 'player');
  }
}
