// A copy of her progress as a file, for a parent to keep somewhere safe.

import { readGameRecord } from '../coach/game-record.js';
import { dayOf } from '../coach/report.js';
import { readSave, upgradeSave } from './save-format.js';

const LABEL = 'twistonaut-backup';

// Version 1 had only the save. Version 2 adds the player and every game.
const VERSION = 2;

/** `backup` is { player: { id, name }, save, games }. */
export function backupToText({ player, save, games }) {
  const { id, name } = player;
  return JSON.stringify({ label: LABEL, version: VERSION, player: { id, name }, save, games });
}

/** Read a backup, or throw an error with a friendly message. `player` is null in the oldest files. */
export function backupFromText(text) {
  let file = null;
  try { file = JSON.parse(text); } catch { /* Handled on the next line. */ }
  if (file?.label !== LABEL) throw new Error('That file is not a Twistonaut backup.');
  if (file.version > VERSION) throw new Error('That backup is from a newer Twistonaut. Update this one first.');
  const save = upgradeSave(file.save);
  const games = (file.games ?? []).map((game) => readGameRecord(game));
  const isDamaged = readSave(save).damagedSizes.length > 0 || games.includes(null);
  if (isDamaged) throw new Error('That backup looks damaged, so nothing was changed.');
  const player = typeof file.player?.id === 'string' ? file.player : null;
  return { player, save, games };
}

export function downloadBackup(backup, today = new Date()) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([backupToText(backup)], { type: 'application/json' }));
  link.download = `twistonaut-backup-${dayOf(today)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}
