// Fills a screen with what is true now, each time it opens.

import { ALL_LEVELS } from '../lessons/worlds.js';
import { WRITER_LEVEL } from './all-screens.js';

/** The game, and the name of the player for the title of a report. */
const withName = (game) => ({ ...game, playerName: game.players.current.name });

const FILL = {
  home: (game) => game.home.show({ ...game.playState, level: game.nextLevel, isDailyDone: game.dailyMode.isDoneToday }),
  prizes: (game) => game.prizesScreen.show(game),
  parent: (game) => game.parentScreen.show(withName(game)),
  map: (game) => game.map.show(game),
  lab: (game) => game.labScreen.show(game),
  guide: (game) => game.guideScreen.show(game.guideName),
  challenge: (game) => game.challengeScreen.show(game.progress),
  report: (game) => game.report.show(withName(game)),
  notebook: (game) => game.notebookScreen.show(game.notebook, { canWrite: game.progress.isOpen(ALL_LEVELS, WRITER_LEVEL.id) }),
  settings: (game) => game.keeper.showLastBackup(),
  play: (game) => {
    game.picture.spin.straighten();
    game.playScreen.say('');
    game.showPuzzle();
  },
};

export const fillScreen = (game, name) => FILL[name]?.(game);
