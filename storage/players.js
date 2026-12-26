// Who plays on this computer. Each player has a save and a history of their
// own, so results never mix.
//
//   { version, current, list: [{ id, name, savedAs }] }
//
// `savedAs` is the ending of the save's name in the browser. The first player
// has none, because saves from before there were players must still open.

import { createId } from '../coach/game-record.js';

const NAME = 'twistonaut-players';
const VERSION = 1;
export const MOST_PLAYERS = 6;
export const LONGEST_NAME = 16;

export class Players {
  constructor(box) {
    this.box = box;
    this.read();
  }

  read() {
    let saved = null;
    try { saved = JSON.parse(this.box?.getItem(NAME) ?? 'null'); } catch { /* A damaged list is made again below. */ }
    const list = (saved?.version === VERSION && Array.isArray(saved.list) ? saved.list : [])
      .filter((player) => typeof player?.id === 'string' && typeof player.savedAs === 'string')
      .map(({ id, name, savedAs }) => ({ id, savedAs, name: tidyName(name) || 'Player' }));
    this.list = list.length > 0 ? list : [{ id: createId(), name: 'Player 1', savedAs: '' }];
    this.currentId = this.list.some(({ id }) => id === saved?.current) ? saved.current : this.list[0].id;
    this.write();
  }

  /** `canSave` is false in a browser that blocks saving. Then there is only one player. */
  write() {
    try {
      this.box.setItem(NAME, JSON.stringify({ version: VERSION, current: this.currentId, list: this.list }));
      this.canSave = true;
    } catch {
      this.canSave = false;
    }
  }

  get current() {
    return this.list.find(({ id }) => id === this.currentId);
  }

  get isFull() {
    return this.list.length >= MOST_PLAYERS;
  }

  choose(id) {
    this.currentId = id;
    this.write();
  }

  rename(name) {
    this.current.name = tidyName(name) || this.current.name;
    this.write();
  }

  /** `id` is given when a player comes from a backup file. */
  add(name, id = createId()) {
    const player = { id, name: tidyName(name) || `Player ${this.list.length + 1}`, savedAs: `-${id}` };
    this.list.push(player);
    this.write();
    return player;
  }

  /** A player who has not played yet can become the one from a backup. */
  become({ id, name }) {
    Object.assign(this.current, { id, name: tidyName(name) || this.current.name });
    this.currentId = id;
    this.write();
  }
}

function tidyName(name) {
  return typeof name === 'string' ? name.trim().replace(/\s+/g, ' ').slice(0, LONGEST_NAME) : '';
}
