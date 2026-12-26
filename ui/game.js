// Joins all the parts of the game together: which screen is showing, which
// cube she is playing with, and what happens after each turn.

import { SoundBox } from '../audio/sound-box.js';
import { shortcutList } from '../builder/shortcut-list.js';
import { makeGameRecord } from '../coach/game-record.js';
import { CubePlayer } from '../controls/cube-player.js';
import { listenToKeyboard } from '../controls/keyboard.js';
import { layersToDrag } from '../controls/layer-choices.js';
import { PointerControls } from '../controls/pointer-controls.js';
import { toEngineMove, toSeenMove } from '../controls/view-names.js';
import { moveToText, parseMove } from '../engine/notation.js';
import { timeToText } from '../engine/stopwatch.js';
import { fillWords } from '../lessons/words.js';
import { ALL_LEVELS } from '../lessons/worlds.js';
import { findTheme } from '../prizes/theme-list.js';
import { Solver } from '../solver/solver.js';
import { HistoryStore } from '../storage/history-store.js';
import { Players } from '../storage/players.js';
import { makeSave } from '../storage/save-format.js';
import { SaveStore, findBrowserStorage } from '../storage/save-store.js';
import { Picture } from '../view/picture.js';
import { themeWithSigns } from '../view/signs.js';
import { buildScreens } from './all-screens.js';
import { BreakTime } from './break-time.js';
import { isCardOpen, openCard } from './cards.js';
import { ChallengeMode } from './challenge-mode.js';
import { CoachBar } from './coach-bar.js';
import { CoachMode } from './coach-mode.js';
import { obey } from './commands.js';
import { DailyMode } from './daily-mode.js';
import { fillScreen } from './fill-screen.js';
import { FreePlay } from './free-play.js';
import { showGuide } from './guide.js';
import { Keeper } from './keeper.js';
import { fillKeyMap } from './key-map.js';
import { LabMode, wasInLab } from './lab-mode.js';
import { LevelMode } from './level-mode.js';
import { reportLoading, hideNotice, showNotice } from './notices.js';
import { watchThePage } from './page-watcher.js';
import { PrizeNews } from './prize-news.js';
import { nameOfGame } from './report-screen.js';
import { Review } from './review-screen.js';
import { WordMode } from './word-mode.js';

const TEXT_SIZES = { 1: '100%', 2: '115%', 3: '130%' };
const SMALLEST_SPACE = 40; // pixels
const find = (id) => document.getElementById(id);

export class Game {
  constructor() {
    const box = findBrowserStorage();
    this.players = new Players(box);
    this.store = new SaveStore(box, this.players.current.savedAs);
    this.history = new HistoryStore(this.players.current.id);
    const saved = this.store.load();
    const { settings, size, puzzles, asleep, progress, run, playTime, backedUp, notebook, prizes, daily } = saved;
    Object.assign(this, { settings, size, puzzles, asleep, progress, run, playTime, backedUp, notebook, prizes, daily });
    this.round = null; // { level, stage, puzzle, goal, words } while she is in a level.
    this.activity = null; // A lesson, a hint or a "Watch it solve" in Zib's bar.
    this.sounds = new SoundBox();
    this.sounds.wakeOnFirstTouch();
    this.picture = new Picture(find('cube'), this.theme, this.settings.signs);
    this.buildControls();
    this.table = this.buildTable();
    this.buildModes();
    buildScreens(this);
    fillKeyMap(find('key-map'));
    this.applySettings();
    watchThePage(this);
    this.picture.stage.start();
    this.showScreen(wasInLab() ? 'lab' : 'home');
    reportLoading(saved, this.screen);
    this.autosave();
    this.history.load().then(() => this.keeper.historyIsHere());
  }

  /** The cube on the table: the one of her level, or the free play one. */
  get puzzle() {
    return this.round?.puzzle ?? this.puzzles.get(this.size);
  }

  /** The try at a level that is on the table: a test, a daily puzzle, or her level. */
  get roundRun() {
    return this.round?.run ?? this.run;
  }

  get theme() {
    const theme = findTheme(this.settings.theme);
    return this.prizes.hasTheme(theme) ? theme : findTheme(null);
  }

  /** The theme with the words Zib uses. They can have a shape, such as "white ●". */
  get spokenTheme() {
    return themeWithSigns(this.theme, this.settings.signs);
  }

  /** Everything that badges and themes can count. */
  get facts() {
    const { progress, history: { games }, daily, notebook } = this;
    return { progress, games, dailies: daily.count, written: notebook.sentences.length };
  }

  // ---- Setting up ----

  buildControls() {
    const { stage, cubeView, spin, animator } = this.picture;
    this.turnSettings = { turnTime: 0, reducedMotion: false };
    this.player = new CubePlayer({
      session: this.puzzle.session,
      view: cubeView,
      animator,
      settings: this.turnSettings,
      onChange: (change) => this.afterChange(change),
    });
    this.pointer = new PointerControls({
      stage,
      cubeView,
      spin,
      player: this.player,
      layersFor: (turn) => layersToDrag(turn, cubeView.size, { arrow: this.picture.tip.arrow, isWide: this.playScreen.panel.isWide }),
    });
    listenToKeyboard((command) => obey(this, command), () => this.screen === 'play', shortcutList.list);
  }

  /** The things that lessons, hints and solutions need. */
  buildTable() {
    const { player, picture, sounds } = this;
    return {
      player,
      picture,
      sounds,
      bar: new CoachBar(),
      solver: new Solver(),
      names: () => picture.spin.names,
      words: (text) => fillWords(text, this.spokenTheme),
      setTurnTime: (time) => {
        if (time === null) this.applySettings();
        else this.turnSettings.turnTime = time;
      },
    };
  }

  /** Each of these runs one part of the game. */
  buildModes() {
    this.words = new WordMode(this, this.table);
    this.coach = new CoachMode(this, this.table);
    this.levels = new LevelMode(this, this.table);
    this.challenge = new ChallengeMode(this, this.table);
    this.dailyMode = new DailyMode(this, this.table);
    this.lab = new LabMode(this, this.table);
    this.freePlay = new FreePlay(this);
    this.news = new PrizeNews(this);
    this.breakTime = new BreakTime(this);
    this.keeper = new Keeper(this);
  }

  applySettings() {
    const { settings, picture } = this;
    const lessMovement = settings.lessMovement || this.prefersLessMovement();
    // Speed 1 takes 0.9 seconds for a turn and speed 10 takes 0.09 seconds.
    this.turnSettings.turnTime = 900 * 0.1 ** ((settings.speed - 1) / 9);
    this.turnSettings.reducedMotion = lessMovement;
    picture.setLessMovement(lessMovement);
    document.body.classList.toggle('less-movement', lessMovement);
    if (this.isLowGraphics !== settings.lowGraphics) {
      this.isLowGraphics = settings.lowGraphics;
      picture.stage.setQuality(settings.lowGraphics ? 'low' : 'high');
    }
    this.sounds.useSettings({ ...settings });
    document.documentElement.style.fontSize = TEXT_SIZES[settings.textSize];
    this.showTheme();
  }

  /** Only when something changed, because it draws small pictures. */
  showTheme() {
    const { theme, settings: { signs } } = this;
    if (this.shownTheme === theme && this.shownSigns === signs) return;
    Object.assign(this, { shownTheme: theme, shownSigns: signs });
    this.picture.useTheme(theme, signs);
  }

  chooseTheme(id) {
    this.settings.theme = id;
    this.showTheme();
    this.autosave();
  }

  prefersLessMovement() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // ---- Screens ----

  showScreen(name) {
    this.screenBefore = this.screen ?? 'home';
    this.screen = name;
    for (const screen of document.querySelectorAll('.screen')) screen.hidden = screen.id !== `${name}-screen`;
    if (this.activity instanceof Review) this.setActivity(null);
    if (name === 'settings' && this.screenBefore !== 'prizes') this.beforeSettings = this.screenBefore;
    if (['home', 'map', 'report', 'challenge', 'prizes', 'lab'].includes(name) && !(name === 'prizes' && this.screenBefore === 'settings')) this.leaveRound();
    this.activity?.pause?.();
    this.pointer.canTurnLayers = name === 'play';
    this.picture.pointOut(null);
    this.picture.confetti.stop();
    this.picture.spin.setDrifting(!['play', 'review'].includes(name));
    if (!['play', 'review'].includes(name)) this.news.leave();
    // The notice may say "look in My prizes" or "in the Builder's Lab", and here she is.
    if (['prizes', 'lab'].includes(name)) hideNotice();
    fillScreen(this, name);
    this.placeCube();
    this.updateClock();
    this.autosave();
    this.moveFocus(name);
    this.breakTime.check();
  }

  /** The button she pressed is hidden now, so the keyboard goes to the top of the new screen. */
  moveFocus(name) {
    if (document.activeElement !== document.body && document.activeElement.checkVisibility?.()) return;
    const title = document.querySelector(`#${name}-screen :is(h1, h2)`);
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }

  /** Keep the cube in the middle of the space the buttons leave free. */
  placeCube() {
    const free = document.querySelector('.screen:not([hidden]) .cube-space')?.getBoundingClientRect();
    this.hasRoom = free?.height >= SMALLEST_SPACE; // A report or a guide can need the whole screen.
    this.showCube();
    if (!this.hasRoom) return;
    const whole = find('cube').getBoundingClientRect();
    this.picture.stage.resize({
      left: free.left, top: free.top, right: whole.right - free.right, bottom: whole.bottom - free.bottom,
    });
  }

  showCube() {
    this.picture.cubeView.object.visible = this.hasRoom && this.isCubeAllowed;
  }

  get isDaily() {
    return Boolean(this.round?.level.isDaily);
  }

  get isWriting() {
    return this.round?.stage === 'write';
  }

  openSettings() {
    this.showScreen('settings');
  }

  play(size) {
    this.chooseSize(size);
    this.showScreen('play');
  }

  get playState() {
    return { puzzles: this.puzzles, size: this.size, playerName: this.players.current.name, canSwitch: this.players.canSave };
  }

  /** Look back at a game. `onBack` returns her to where she came from. */
  openReview(report, onBack) {
    const { session } = this.puzzle;
    this.showScreen('review');
    this.words.showTexts(report.game.words);
    this.start(new Review({
      table: this.table,
      session,
      report,
      title: nameOfGame(report.game, this.table.words),
      words: this.coach.wordsFor(report.analysis),
      onBack: () => { this.setActivity(null); onBack(); },
      onPractice: (practice) => { this.setActivity(null); this.coach.practise(practice); },
    }));
  }

  /** In the middle of a puzzle she can ask what the coach sees so far. */
  reviewSoFar() {
    const { puzzle, round, roundRun: run } = this;
    const record = makeGameRecord({ puzzle, run: round ? run : null, result: 'stopped', showsTime: this.settings.showTimer });
    this.openReview(this.coach.lookAt(record), () => this.showScreen('play'));
  }

  // ---- Levels ----

  /** The level to play next, and whether she is in the middle of it. Null when all are done. */
  get nextLevel() {
    const level = this.run?.level ?? this.progress.nextLevel(ALL_LEVELS);
    return level && { level, isUnderWay: Boolean(this.run) };
  }

  playNextLevel() {
    const { nextLevel } = this;
    this.showScreen('map');
    if (nextLevel?.isUnderWay) this.levels.resume();
    else if (nextLevel) this.levels.choose(nextLevel.level);
  }

  /** Put a level's cube on the table. */
  enterRound(round) {
    this.setActivity(null);
    this.round = round;
    this.playScreen.showSize(round.puzzle.session.cube.size);
    this.player.dropWaitingTurns();
    this.words.open(round.words ?? null, round.words ?? round.texts ?? null);
    this.player.open(round.puzzle.session);
    this.showScreen('play');
    this.picture.spin.goHome();
  }

  /** Back to the free play cube. A level she has begun on her own stays saved. */
  leaveRound() {
    this.setActivity(null);
    if (!this.round) return;
    if (this.challenge.isOn) this.challenge.left();
    this.round = null;
    this.words.open(null);
    this.playScreen.showSize(this.size);
    this.player.dropWaitingTurns();
    this.player.open(this.puzzle.session);
  }

  start(activity) {
    this.setActivity(activity);
    activity.begin();
  }

  setActivity(activity) {
    this.activity?.close();
    if (this.activity instanceof Review) this.words.showTexts();
    this.activity = activity;
    this.picture.showTip();
    this.playScreen.say('');
    if (!activity) this.table.bar.hide();
  }

  get isShow() {
    return Boolean(this.activity?.isShow);
  }

  /** Runs on every frame, because she can roll the cube at any moment. */
  watchActivity() {
    const { isShow } = this;
    if (this.wasShow !== isShow) {
      this.wasShow = isShow;
      this.pointer.canTurnLayers = !isShow;
      find('play-screen').classList.toggle('watching', isShow);
      this.updateClock();
    }
    // A word can come to the front just by rolling the cube.
    if (this.screen === 'play' && !isShow && this.words.looked() && this.isJustSolved(this.player.session)) this.finishPuzzle();
    this.activity?.looked();
    if (this.screen === 'play') this.challenge.tick();
  }

  async pause() {
    this.activity?.pause?.();
    showGuide(find('pause-guide'), 'paused');
    const canReview = !this.isShow && this.puzzle.hasGoal && this.puzzle.recording.path.length > 0 && !['together', 'test'].includes(this.round?.stage);
    find('pause-review').hidden = !canReview;
    const answer = await openCard('pause-card');
    if (answer === 'home') this.showScreen('home');
    if (answer === 'review') this.reviewSoFar();
    if (answer === 'settings') this.openSettings();
    if (answer === 'help') this.help();
  }

  help() {
    openCard('help-card');
  }

  notice(text) {
    showNotice(text);
  }

  // ---- Turning ----

  /** Turn by the name she sees now, such as "R'" for the right side. */
  turnSeen(name) {
    if (!this.isShow) this.player.turn(this.engineMove(name));
  }

  turnMiddle(name) {
    const { size } = this.puzzle.session.cube;
    if (size % 2 === 1) this.turnSeen(name);
    else this.playScreen.say(`A ${size}×${size} has no single middle layer.`);
  }

  engineMove(name) {
    return toEngineMove(parseMove(name, this.puzzle.session.cube.size), this.picture.spin.names);
  }

  afterChange({ kind, move, by }) {
    const { session } = this.player;
    if (move) this.sounds.turn({ isQuiet: kind === 'scramble' });
    const isHerTurn = move && kind !== 'scramble' && !this.isShow;
    if (isHerTurn) {
      if (session === this.puzzle.session) this.puzzle.record({ kind, move, by, names: this.picture.spin.names });
      const words = { undo: 'Undo: ', redo: 'Redo: ' }[kind] ?? '';
      const seen = toSeenMove(move, this.picture.spin.names);
      this.playScreen.say(words + moveToText(seen, session.cube.size));
    } else {
      this.playScreen.say('');
    }
    if (isHerTurn) this.words.turned();
    if (isHerTurn && this.isJustSolved(session)) this.finishPuzzle();
    else this.activity?.turned({ kind, move });
    if (isHerTurn) this.coach.turned();
    this.showPuzzle();
    this.updateClock();
    this.autosave();
  }

  /** Lessons and playing along with Zib have their own endings. */
  isJustSolved(session) {
    const canFinish = !this.round || ['alone', 'test'].includes(this.round.stage);
    return canFinish && this.puzzle.session === session && this.puzzle.checkSolved(this.picture.spin.names);
  }

  finishPuzzle() {
    this.setActivity(null);
    if (this.challenge.isOn) this.challenge.solved();
    else if (this.isDaily) this.dailyMode.solved();
    else if (this.round) this.levels.finishAlone();
    else {
      const report = this.coach.finish(this.puzzle);
      this.news.check(report.game);
      this.freePlay.celebrate(this.puzzle, report);
    }
  }

  // ---- Puzzles ----

  chooseSize(size) {
    if (size === this.size) return;
    this.setActivity(null);
    this.size = size;
    this.playScreen.showSize(size);
    this.player.hurryUp();
    this.player.open(this.puzzle.session);
    this.showPuzzle();
    this.updateClock();
  }

  showPuzzle() {
    const { round, puzzle, settings } = this;
    const isAlone = round?.stage === 'alone';
    this.playScreen.showTools({ stage: round?.stage ?? null, hasHints: this.levels.hasHints, canHint: this.levels.canHint, isDaily: this.isDaily, isMine: Boolean(round?.level.isMine) });
    this.playScreen.showPuzzle(puzzle, {
      showTimer: this.challenge.isOn || (settings.showTimer && (!round || isAlone)),
      goal: round && this.table.words(round.level.goal) + (round.words?.isReal ? ', all upright' : ''),
      target: isAlone ? this.roundRun?.target : null,
    });
    this.showTime();
  }

  showTime() {
    if (this.challenge.isOn) this.playScreen.showTime(this.challenge.clock);
    else this.playScreen.showTime({ text: timeToText(this.puzzle.clock.milliseconds) });
  }

  /** The clock runs only while she can really play. */
  updateClock() {
    const canPlay = this.screen === 'play' && !document.hidden && !isCardOpen() && !this.isShow;
    const runs = [this.run, this.round?.run, this.daily.run].filter(Boolean);
    for (const puzzle of [...this.puzzles.values(), ...runs.map((run) => run.puzzle)]) {
      if (canPlay && puzzle === this.puzzle && puzzle.isUnderWay) puzzle.clock.start();
      else puzzle.clock.pause();
    }
    this.challenge.updateLooking(canPlay);
    // Nobody plans the next turns of a test while its clock rests.
    this.isCubeAllowed = canPlay || !this.challenge.isSecret;
    this.showCube();
  }

  autosave() {
    if (this.store.save(makeSave(this)) || this.hasWarned) return;
    this.hasWarned = true;
    this.notice('This browser is not saving your game, so keep this page open.');
  }
}
