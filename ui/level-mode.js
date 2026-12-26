// Takes her through a level: the lesson, a try together with Zib, then a try
// on her own that earns stars. It also gives hints and shows solutions.

import { Puzzle } from '../engine/puzzle.js';
import { timeToText } from '../engine/stopwatch.js';
import { LevelRun } from '../lessons/level-run.js';
import { SOLVE_IT, makePlan } from '../lessons/planner.js';
import { whyFor, wordsOf } from '../lessons/words.js';
import { ALL_LEVELS } from '../lessons/worlds.js';
import { methodFor } from '../solver/methods.js';
import { ask, isCardOpen } from './cards.js';
import { HintPlayer } from './hint-player.js';
import { LessonPlayer } from './lesson-player.js';
import { openDoneCard, openLevelCard } from './level-cards.js';
import { WatchPlayer } from './watch-player.js';
import { makeWriterBoxes } from '../words/word-maker.js';
import { Writer } from './writer.js';

const REALLY_TRIED = 4; // turns
const noHelp = () => ({ question: 0, piece: 0, arrow: 0, move: 0 });

export class LevelMode {
  constructor(game, table) {
    this.game = game;
    this.table = table;
  }

  // ---- Choosing ----

  async choose(level) {
    const { progress, run, settings } = this.game;
    const answer = await openLevelCard({
      level,
      words: this.table.words,
      record: progress.of(level.id),
      wantsEasier: progress.wantsEasier(level.id),
      isUnderWay: run?.level === level,
      isReal: settings.realStickers,
      onReal: (isReal) => { settings.realStickers = isReal; this.game.autosave(); },
    });
    if (answer === 'carryOn') this.resume();
    if (answer === 'write') this.startWriting(level);
    if (answer === 'lesson') this.startLesson(level);
    if (answer === 'together') this.startTogether(level);
    if (answer === 'alone') this.startAlone(level, 'normal');
    if (answer === 'easy' || answer === 'challenge') this.startAlone(level, answer);
  }

  startLesson(level) {
    const puzzle = new Puzzle(level.size);
    this.game.enterRound({ level, stage: 'lesson', puzzle, words: level.lessonWords?.() });
    const alone = { icon: 'play', text: 'On my own', onClick: () => this.startAlone(level, 'normal') };
    const together = { icon: 'hint', text: 'Try it with Zib', isMain: true, onClick: () => this.startTogether(level) };
    const finish = { icon: 'right', text: 'Finish', isMain: true, onClick: () => this.finishLesson(level) };
    const write = { icon: 'pencil', text: 'Start writing', isMain: true, onClick: () => this.startWriting(level) };
    this.start(new LessonPlayer({
      table: this.table,
      level,
      endButtons: level.isWriter ? [write] : level.makePuzzle ? [together, alone] : [finish],
      onStep: () => this.game.words.restart(),
      openSession: (session) => {
        puzzle.session = session;
        this.table.player.open(session);
      },
    }));
  }

  startTogether(level) {
    const { puzzle, goal, words } = this.startRun(level, 'easy');
    this.game.enterRound({ level, stage: 'together', puzzle, goal, words });
    this.start(new HintPlayer({
      table: this.table,
      session: puzzle.session,
      goal,
      help: noHelp(),
      isGuided: true,
      onFinish: () => this.finishTogether(level),
    }));
  }

  async startAlone(level, difficulty) {
    const { run, progress } = this.game;
    if (run?.puzzle.turns > 0) {
      const isSure = await ask({
        title: 'Start a new puzzle?', yes: 'New puzzle', no: 'Not now', text: 'The level you are in the middle of will be cleared.',
      });
      if (!isSure) return;
      if (run.puzzle.turns >= REALLY_TRIED) progress.gaveItATry(run.level.id);
      this.game.coach.leave(run.puzzle, run);
    }
    this.game.run = this.startRun(level, difficulty);
    this.resume();
  }

  resume() {
    const { run } = this.game;
    const { level, puzzle, goal, words } = run;
    this.game.enterRound({ level, stage: 'alone', puzzle, goal, words });
    this.game.coach.watchRun(run);
  }

  startRun(level, difficulty) {
    const isReal = Boolean(level.canBeReal && this.game.settings.realStickers);
    return LevelRun.start(level, difficulty, undefined, { isReal });
  }

  /** The Free Writer: no puzzle, just words and a place to write. */
  startWriting(level) {
    const { game } = this;
    const words = { boxes: makeWriterBoxes(), isReal: false };
    game.enterRound({ level, stage: 'write', puzzle: new Puzzle(level.size), texts: words });
    this.start(new Writer({
      table: this.table,
      words,
      notebook: game.notebook,
      onChange: () => game.autosave(),
      onNewWords: () => this.startWriting(level),
      onNotebook: () => game.showScreen('notebook'),
      onSave: () => {
        this.table.sounds.found();
        if (!game.progress.isDone(level.id)) this.finish({ level, stars: 3 });
        else game.news.check();
      },
    }));
  }

  start(activity) {
    this.game.start(activity);
  }

  // ---- Finishing ----

  finishLesson(level) {
    this.game.setActivity(null);
    this.finish({ level, stars: 3 });
  }

  async finishTogether(level) {
    this.table.bar.show({
      title: 'We did it together!',
      text: 'Now you know how it goes. Do you want to try one on your own?',
      buttons: [
        { icon: 'play', text: 'On my own', isMain: true, onClick: () => this.startAlone(level, 'normal') },
        { icon: 'again', text: 'Another one together', onClick: () => this.startTogether(level) },
      ],
    });
    this.table.sounds.solved();
    this.table.picture.celebrate();
  }

  finishAlone() {
    const { run } = this.game;
    const report = this.game.coach.finish(run.puzzle, run);
    this.game.run = null;
    this.finish({ level: run.level, stars: run.stars, run, report });
  }

  async finish({ level, stars, run = null, report = null }) {
    const { game } = this;
    const { round } = game;
    const difficulty = run?.difficulty ?? 'normal';
    game.progress.finish(level.id, stars, difficulty);
    game.news.check(report?.game);
    this.table.sounds.solved();
    await this.table.picture.celebrate();
    if (game.screen === 'play' && game.round === round && !isCardOpen()) this.showDone({ level, stars, run, report, difficulty });
  }

  async showDone({ level, stars, run, report, difficulty }) {
    const { game } = this;
    const next = level.isMine ? null : ALL_LEVELS[ALL_LEVELS.indexOf(level) + 1];
    const answer = await openDoneCard({
      run,
      level,
      stars,
      hasNext: Boolean(next) && game.progress.isOpen(ALL_LEVELS, next.id),
      wantsEasier: !level.isMine && game.progress.wantsEasier(level.id) && stars < 2,
      showTime: game.settings.showTimer && run ? ` in ${timeToText(run.puzzle.clock.milliseconds)}` : '',
      drawNews: (box) => game.news.draw(box),
      drawScore: report && ((box) => game.coach.drawCard(box, report, 'done-card')),
    });
    if (answer === 'again') this.startAlone(level, difficulty);
    else if (answer === 'real') this.startAlone(level, 'normal');
    else if (answer === 'easy' || answer === 'challenge') this.startAlone(level, answer);
    else if (answer === 'practice') game.coach.practise(report.card.nextStep.practice);
    else if (answer === 'stay') return;
    else if (answer === 'notebook') game.showScreen('notebook');
    else if (answer === 'review') game.openReview(report, () => { game.showScreen('play'); this.showDone({ level, stars, run, report, difficulty }); });
    else game.showScreen(level.isMine ? 'lab' : 'map');
    if (answer === 'next') this.choose(next);
  }

  // ---- Hints and solutions ----

  /** The 5x5 has no method yet, so Zib cannot help there. */
  get hasHints() {
    const { round, puzzle } = this.game;
    const canSolve = methodFor(puzzle.session.cube.size) !== null;
    return round ? ['alone', 'test'].includes(round.stage) && (canSolve || round.level.hints === 'words') : canSolve;
  }

  get canHint() {
    const { round, puzzle } = this.game;
    if (this.game.challenge.isOn) return this.game.challenge.canHint;
    if (!this.hasHints) return false;
    if (round) return round.stage === 'alone' && !puzzle.isSolved;
    return !puzzle.session.cube.isSolved();
  }

  hint() {
    const { game } = this;
    if (game.activity instanceof HintPlayer) game.activity.further();
    if (game.activity?.isNote) game.setActivity(null); // She has read it.
    if (game.activity || !this.canHint) return;
    const { puzzle } = game;
    this.start(new HintPlayer({
      table: this.table,
      session: puzzle.session,
      goal: game.round?.goal ?? SOLVE_IT,
      help: game.round ? game.roundRun.help : noHelp(),
      onHelp: (name) => puzzle.recording.addHelp(name, puzzle.clock.milliseconds),
      onClose: () => game.setActivity(null),
      onFinish: () => game.setActivity(null),
      onWatch: game.challenge.isOn ? null : () => this.askToWatch(),
    }));
  }

  async askToWatch() {
    const { round, roundRun: run } = this.game;
    if (round && !run.hasWatched) {
      const isSure = await ask({
        title: 'Watch the whole way?', yes: 'Watch it', no: 'Not now',
        text: 'Your cube waits for you. You can still finish it yourself afterwards, for one star.',
      });
      if (!isSure) return;
      run.hasWatched = true;
    }
    const { puzzle } = this.game;
    puzzle.recording.addHelp('watch', puzzle.clock.milliseconds);
    this.watch(round ? round.level.hints : 'method');
  }

  async watch(way) {
    const { game, table } = this;
    game.setActivity(null);
    const { session } = game.puzzle;
    const goal = game.round?.goal ?? { ...SOLVE_IT, hints: way };
    table.bar.think();
    let steps;
    try {
      steps = await makePlan({ session, names: table.names(), goal, solver: table.solver });
    } catch (problem) {
      console.error(problem);
      table.bar.hide();
      return;
    }
    if (game.puzzle.session !== session || game.screen !== 'play') return;
    this.start(new WatchPlayer({
      table,
      session,
      items: steps.flatMap((step) => step.moves.slice(step.skip).map((move, i) => (
        { move, title: table.words(wordsOf(step).title), text: whyFor(step, step.skip + i) }))),
      intro: 'I will show you on a copy. Press Play, or go one step at a time.',
      outro: 'And that is how it goes! Your own cube is waiting for you.',
      closeText: 'My cube',
      ways: game.round ? [] : [['method', "Zib's way"], ['shortest', methodFor(session.cube.size).isShortest ? 'Shortest way' : 'A short way']].map(([name, text]) => (
        { text, isChosen: name === way, onClick: () => name !== way && this.watch(name) })),
      onClose: () => game.setActivity(null),
    }));
  }
}
