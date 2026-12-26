// What a save looks like, and how to read one safely.
//
//   { version, settings, size, puzzles: { 2: ..., 3: ..., 4: ... }, progress, run, playTime, backedUp, notebook, prizes, daily }
//
// `progress` holds her stars. `run` is a level she has started but not finished.
// `asleep` keeps cubes of a size that is not in my-stuff/cubes.js any more.
// `playTime` is how long she played each day. `backedUp` says how many games
// she had at the last backup, and when that was. `notebook` holds the sentences
// she wrote. `prizes` are her badges and themes, and `daily` the days on which she
// finished the daily puzzle. Finished games are kept apart, in history-store.js.
//
// When the shape of a save changes, raise SAVE_VERSION and add a step to
// UPGRADES that turns the old shape into the new one. Never delete old steps:
// somebody's save may still need them.

import { SIZES_TO_PLAY } from '../builder/cube-list.js';
import { Puzzle } from '../engine/puzzle.js';
import { Daily } from '../lessons/daily.js';
import { LevelRun } from '../lessons/level-run.js';
import { Progress } from '../lessons/progress.js';
import { Prizes } from '../prizes/prizes.js';
import { Notebook } from './notebook.js';
import { PlayTime } from './play-time.js';
import { readSettings } from './settings.js';

export const SAVE_VERSION = 5;
const FIRST_SIZE = 3;
const UPGRADES = {
  1: (save) => ({ ...save, version: 2, progress: {}, run: null }), // Stage 4 added levels.
  2: (save) => ({ ...save, version: 3, playTime: {}, backedUp: null }), // Stage 5 added the report.
  3: (save) => ({ ...save, version: 4, notebook: {} }), // Stage 7 added the Word Cube.
  4: (save) => ({ ...save, version: 5, prizes: {}, daily: {} }), // Stage 10 added badges, themes and the daily puzzle.
};

export function makeSave({ settings, size, puzzles, asleep = {}, progress, run, playTime, backedUp, notebook, prizes, daily }) {
  return {
    version: SAVE_VERSION,
    settings,
    size,
    puzzles: { ...asleep, ...Object.fromEntries([...puzzles].map(([key, puzzle]) => [key, puzzle.toSaveData()])) },
    progress: progress.toSaveData(),
    run: run?.toSaveData() ?? null,
    playTime: playTime.toSaveData(),
    backedUp,
    notebook: notebook.toSaveData(),
    prizes: prizes.toSaveData(),
    daily: daily.toSaveData(),
  };
}

/** Bring an older save up to date. A save this game cannot understand is refused. */
export function upgradeSave(save, upgrades = UPGRADES, newest = SAVE_VERSION) {
  if (!Number.isInteger(save?.version) || save.version > newest) {
    throw new Error('This save is not one I can read.');
  }
  let current = save;
  while (current.version < newest) {
    if (!upgrades[current.version]) throw new Error('This save is too old for me to read.');
    current = upgrades[current.version](current);
  }
  return current;
}

/**
 * Turn a save into things the game can use. Each cube is read on its own, so
 * one damaged cube never takes the others with it.
 */
export function readSave(save) {
  const damagedSizes = [];
  const puzzles = new Map(SIZES_TO_PLAY.map((size) => {
    const saved = save?.puzzles?.[size];
    if (!saved) return [size, new Puzzle(size)];
    try {
      const puzzle = Puzzle.fromSaveData(saved);
      if (puzzle.session.cube.size === size) return [size, puzzle];
    } catch { /* Handled below, together with a cube of an unexpected size. */ }
    damagedSizes.push(size);
    return [size, new Puzzle(size)];
  }));
  const size = SIZES_TO_PLAY.includes(save?.size) ? save.size : FIRST_SIZE;
  // Cubes that are not in my-stuff/cubes.js any more. We keep them, in case she puts that size back.
  const asleep = Object.fromEntries(Object.entries(save?.puzzles ?? {}).filter(([key]) => !SIZES_TO_PLAY.includes(Number(key))));
  return {
    settings: readSettings(save?.settings),
    size,
    puzzles,
    asleep,
    damagedSizes,
    progress: new Progress(save?.progress),
    run: readRun(save?.run),
    playTime: new PlayTime(save?.playTime),
    backedUp: Number.isFinite(save?.backedUp?.at) && Number.isInteger(save.backedUp.games) ? save.backedUp : null,
    notebook: new Notebook(save?.notebook),
    prizes: new Prizes(save?.prizes),
    daily: new Daily(save?.daily),
  };
}

/** A damaged level is simply left out: she keeps her stars and can start it again. */
function readRun(saved) {
  try {
    return saved ? LevelRun.fromSaveData(saved) : null;
  } catch {
    return null;
  }
}
