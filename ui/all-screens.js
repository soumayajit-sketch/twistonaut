// Makes every screen and says what its buttons do. The screens know nothing
// about each other: they only call the functions they get here.

import { toSeenMove } from '../controls/view-names.js';
import { moveToText } from '../engine/notation.js';
import { ALL_LEVELS, WORLDS } from '../lessons/worlds.js';
import { makeSave } from '../storage/save-format.js';
import { ChallengeScreen } from './challenge-screen.js';
import { GuideScreen } from './guide-screen.js';
import { HomeScreen } from './home-screen.js';
import { LabScreen } from './lab-screen.js';
import { MapScreen } from './map-screen.js';
import { NotebookScreen } from './notebook-screen.js';
import { ParentScreen } from './parent-screen.js';
import { PlayScreen } from './play-screen.js';
import { PlayerCard } from './player-card.js';
import { PrizesScreen } from './prizes-screen.js';
import { ReportScreen } from './report-screen.js';
import { SettingsScreen } from './settings-screen.js';

export const WRITER_LEVEL = ALL_LEVELS.find(({ isWriter }) => isWriter);

const prizesScreen = (game) => new PrizesScreen({
  words: game.table.words,
  onBack: () => game.showScreen(game.screenBefore),
  onTheme: (id) => { game.chooseTheme(id); game.prizesScreen.show(game); },
});

const challengeScreen = (game) => new ChallengeScreen({
  onBack: () => game.showScreen('home'),
  onChoose: (test, cube) => game.challenge.choose(test, cube),
  onPlayAnything: (isOn) => {
    game.progress.playAnything = isOn;
    game.challengeScreen.show(game.progress);
    game.autosave();
  },
});

const map = (game) => new MapScreen({
  worlds: WORLDS,
  words: game.table.words,
  onBack: () => game.showScreen('home'),
  onChoose: (level) => game.levels.choose(level),
  onPlayAnything: (isOn) => {
    game.progress.playAnything = isOn;
    game.map.show(game, game.map.world); // She stays in the world she is looking at.
    game.autosave();
  },
});

const home = (game) => new HomeScreen({
  onPlay: (size) => game.play(size),
  onLevels: () => game.playNextLevel(),
  onDaily: () => game.dailyMode.choose(),
  onChallenge: () => game.showScreen('challenge'),
  onPrizes: () => game.showScreen('prizes'),
  onLab: () => game.showScreen('lab'),
  onReport: () => game.showScreen('report'),
  onNotebook: () => game.showScreen('notebook'),
  onPlayers: () => game.playerCard.open(),
  onSettings: () => game.openSettings(),
});

const playerCard = (game) => new PlayerCard({
  players: game.players,
  onSwitch: (id) => game.keeper.switchPlayer(id),
  onRename: () => game.showScreen('home'),
});

const report = (game) => new ReportScreen({
  words: game.table.words,
  onBack: () => game.showScreen('home'),
  onPlay: () => game.playNextLevel(),
  onParent: () => game.showScreen('parent'),
  onOpen: (record) => game.openReview(game.coach.lookAt(record), () => game.showScreen('report')),
});

const parentScreen = (game) => new ParentScreen({ words: game.table.words, onBack: () => game.showScreen('report') });

const notebookScreen = (game) => new NotebookScreen({
  onBack: () => game.showScreen(game.isWriting ? 'play' : 'home'),
  onWrite: () => (game.isWriting ? game.showScreen('play') : game.levels.startWriting(WRITER_LEVEL)),
  onChange: () => game.autosave(),
});

const labScreen = (game) => new LabScreen({
  onBack: () => game.showScreen('home'),
  onReload: () => game.lab.readFilesAgain(),
  onGuide: (name) => { game.guideName = name; game.showScreen('guide'); },
  onPlay: (level) => game.lab.play(level),
  onWatch: (pattern) => game.lab.watch(pattern),
  onListen: (tune) => game.lab.listen(tune),
  onPrizes: () => game.showScreen('prizes'),
});

const guideScreen = (game) => new GuideScreen({ onBack: () => game.showScreen('lab') });

const playScreen = (game) => new PlayScreen({
  turnSeen: (name) => game.turnSeen(name),
  pointOut: (name) => game.picture.pointOut(name && game.engineMove(name)),
  chooseSize: (size) => game.chooseSize(size),
  scramble: () => game.freePlay.scramble(),
  newCube: () => game.freePlay.newCube(),
  undo: () => game.player.undo(),
  redo: () => game.player.redo(),
  hint: () => game.levels.hint(),
  again: () => (game.isDaily ? game.dailyMode.startAgain() : game.levels.startAlone(game.round.level, game.run?.difficulty ?? 'normal')),
  map: () => game.showScreen(game.round.level.isMine ? 'lab' : 'map'),
  stop: () => game.challenge.stop(),
  straighten: () => game.picture.spin.straighten(),
  home: () => game.showScreen('home'),
  pause: () => game.pause(),
  help: () => game.help(),
  settings: () => game.openSettings(),
});

const settingsScreen = (game) => new SettingsScreen({
  settings: game.settings,
  onChange: (name, value) => {
    game.settings[name] = value;
    game.applySettings();
    game.autosave();
  },
  onBack: () => game.showScreen(game.beforeSettings),
  onColours: () => game.showScreen('prizes'),
  getBackup: () => ({ player: game.players.current, save: makeSave(game), games: game.history.games }),
  onSaved: (backup) => game.keeper.backupWasSaved(backup),
  onRestore: (backup) => game.keeper.restore(backup),
});

const BUILDERS = { prizesScreen, challengeScreen, map, home, playerCard, report, parentScreen, notebookScreen, labScreen, guideScreen, playScreen, settingsScreen };

export function buildScreens(game) {
  for (const [name, build] of Object.entries(BUILDERS)) game[name] = build(game);
  game.playScreen.showSize(game.size);
  followTheArrow(game);
}

/** The move buttons show the layers that Zib's arrow is about. */
function followTheArrow(game) {
  game.picture.onArrow = (move) => {
    const { size } = game.picture.cubeView;
    game.playScreen.panel.follow(move && moveToText(toSeenMove(move, game.picture.spin.names), size));
  };
}
