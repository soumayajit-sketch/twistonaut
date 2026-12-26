// Runs the timed tests: the rules, 3-2-1, looking, the clock, and the result.
// The rules about time are in challenge/, and nothing here decides them.

import { describeHowFar } from '../challenge/how-far.js';
import { LOOKING_TIME, TestRun } from '../challenge/test-run.js';
import { Stopwatch, timeToText } from '../engine/stopwatch.js';
import { ask, isCardOpen } from './cards.js';
import { ReadyPlayer } from './ready-player.js';
import { openResultCard, openRulesCard } from './test-cards.js';

const REST_BETWEEN = 1100; // A moment to enjoy it, before the next puzzle of a Pressure Test.

export class ChallengeMode {
  constructor(game, table) {
    this.game = game;
    this.table = table;
    this.testRun = null;
  }

  /** True while a cube of a test is on the table, solved or not. */
  get isOn() {
    return this.game.round?.stage === 'test';
  }

  /** The clock matters now, so nobody may peek at the cube while it rests. */
  get isSecret() {
    return this.isOn && !this.testRun.isOver && !this.testRun.isEnded && !this.testRun.run.puzzle.isSolved;
  }

  get canHint() {
    const { test, isOver, run } = this.testRun;
    return (test.clock === 'quiet' || isOver) && !run.puzzle.isSolved;
  }

  // ---- Beginning ----

  async choose(test, cube, chosen = null) {
    const { game } = this;
    const { settings, progress, history } = game;
    const { answer, puzzle, limits } = await openRulesCard({
      test, cube, progress, settings, chosen, games: history.games, words: this.table.words,
      onSound: (isOn) => game.settingsScreen.tick('timeSounds', isOn),
    });
    if (answer !== 'start' && answer !== 'breath') return;
    this.cube = cube;
    this.report = null;
    this.testRun = new TestRun({ test, puzzle, limits });
    this.openRound(answer === 'breath');
  }

  openRound(withBreath = false) {
    const { testRun, game } = this;
    const { run, test, round, rounds, limit } = testRun;
    this.looking = new Stopwatch();
    this.wasNearly = false;
    this.howFar = null;
    game.enterRound({ level: run.level, stage: 'test', run, puzzle: run.puzzle, goal: run.goal, words: run.words });
    const time = limit === null ? '' : `, ${timeToText(limit)}`;
    game.start(new ReadyPlayer({
      withBreath,
      title: rounds > 1 ? `Puzzle ${round + 1} of ${rounds}${time}` : `${test.name}${time}`,
      onGo: () => game.setActivity(null),
      onPause: () => game.pause(),
    }));
  }

  // ---- The clock ----

  /** Looking time runs like the puzzle's clock: only while she can really play. */
  updateLooking(canPlay) {
    if (!this.isOn) return;
    if (canPlay && !this.testRun.run.puzzle.isUnderWay && !this.testRun.run.puzzle.isSolved) this.looking.start();
    else this.looking.pause();
  }

  /** Runs on every frame. Slow frames do no harm, because every time comes from a clock. */
  tick() {
    const { game, testRun } = this;
    if (!this.isOn || game.isShow || testRun.isEnded) return;
    const { puzzle } = testRun.run;
    if (testRun.limit !== null && !puzzle.isUnderWay && !puzzle.isSolved && this.looking.milliseconds >= LOOKING_TIME) {
      puzzle.isStarted = true;
      game.updateClock();
    }
    game.showTime();
    if (puzzle.isSolved) return;
    if (testRun.isNearly && !this.wasNearly) {
      this.wasNearly = true;
      this.playSound('nearly');
    }
    if (testRun.checkTime()) this.timeIsUp();
  }

  playSound(name) {
    if (this.testRun.test.clock === 'countdown' && this.game.settings.timeSounds) this.table.sounds[name]();
  }

  /** What to show at the top: { text, isNearly }. */
  get clock() {
    const { test, run: { puzzle }, limit, left, used, isOver, isNearly } = this.testRun;
    const isWaiting = !puzzle.isUnderWay && !puzzle.isSolved;
    if (isWaiting) return { text: limit === null ? 'Look first!' : `Look first! ${timeToText(limit)}`, isNearly: false };
    if (test.clock === 'quiet') return { text: timeToText(used), isNearly };
    if (test.clock === 'average') {
      return { text: `${timeToText(used)}, ${isOver ? 'past' : isNearly ? 'nearly' : 'goal'} ${timeToText(limit)}`, isNearly };
    }
    if (isOver) return { text: 'No clock now', isNearly: false };
    const text = timeToText(Math.ceil(left / 1000) * 1000);
    return { text: isNearly ? `Nearly: ${text} left` : `${text} left`, isNearly };
  }

  timeIsUp() {
    const { game, testRun } = this;
    this.howFar = describeHowFar(testRun.run);
    game.showPuzzle(); // Hints are back.
    if (testRun.test.clock !== 'countdown') return;
    this.playSound('timeUp');
    game.start(new TimeUpCard({ mode: this, table: this.table }));
  }

  /** The tab is hidden, or she clicked somewhere else. */
  interrupted() {
    if (this.isSecret && this.game.screen === 'play' && !isCardOpen()) this.game.pause();
  }

  // ---- Ending ----

  /** She solved it, in time or later. */
  async solved() {
    const { game, testRun } = this;
    const { round } = game;
    const report = game.coach.finish(testRun.run.puzzle, testRun.run);
    this.report = report;
    testRun.finishRound(report.game);
    game.news.check(report.game);
    if (testRun.hasNextRound) {
      this.table.sounds.found();
      await new Promise((resolve) => { setTimeout(resolve, REST_BETWEEN); });
      if (game.round === round && !testRun.isEnded) this.nextRound();
      return;
    }
    this.table.sounds.solved();
    await this.table.picture.celebrate();
    if (game.screen === 'play' && game.round === round && !isCardOpen()) this.showResult();
  }

  nextRound() {
    if (this.game.screen !== 'play') return;
    this.testRun.nextRound();
    this.openRound();
  }

  /** Write down a cube she did not finish. */
  keepUnfinished() {
    const { testRun, game } = this;
    const { puzzle } = testRun.run;
    puzzle.clock.pause();
    if (puzzle.isSolved || testRun.games[testRun.round]) return;
    this.howFar ??= describeHowFar(testRun.run);
    const report = puzzle.turns > 0 ? game.coach.keepStopped(puzzle, testRun.run) : null;
    testRun.finishRound(report?.game ?? null);
    if (this.report?.game.result !== 'solved') this.report = report;
  }

  skipRound() {
    this.keepUnfinished();
    this.nextRound();
  }

  /** The Stop button. */
  async stop() {
    const { testRun, game } = this;
    if (testRun.run.puzzle.isSolved && !testRun.hasNextRound) { this.showResult(); return; }
    if (this.isSecret && !(await ask({ title: 'Stop this test?', text: 'You can start it again whenever you like.', yes: 'Stop', no: 'Keep playing' }))) return;
    this.end();
  }

  /** Stop here, and look at what she did. */
  end() {
    this.keepUnfinished();
    this.testRun.isEnded = true;
    this.game.setActivity(null);
    if (this.testRun.games.some(Boolean)) this.showResult();
    else this.game.showScreen('challenge');
  }

  /** She goes to another screen that puts the cube away. */
  left() {
    this.keepUnfinished();
  }

  async showResult() {
    const { game, testRun, report, howFar } = this;
    testRun.isEnded = true;
    const answer = await openResultCard({
      testRun, howFar, report, games: game.history.games, drawNews: (box) => game.news.draw(box), drawScore: (box) => game.coach.drawCard(box, report, 'result-card'),
    });
    if (answer === 'review') {
      game.openReview(report, () => { game.showScreen('play'); this.showResult(); });
      return;
    }
    if (answer === 'practice' || answer === 'calm') {
      game.leaveRound();
      game.coach.practise(answer === 'calm' ? { level: testRun.puzzle.level.id, difficulty: 'normal' } : report.card.nextStep.practice);
      return;
    }
    game.showScreen('challenge');
    if (answer === 'again') this.choose(testRun.test, this.cube, testRun.puzzle);
  }
}

/** The time is up: how far she got, and what she would like to do. It goes away when she turns again. */
class TimeUpCard {
  constructor({ mode, table }) {
    Object.assign(this, { mode, table });
    this.isNote = true;
  }

  begin() {
    const { mode, table } = this;
    const { testRun, game, howFar } = mode;
    table.bar.show({
      title: 'The time is up',
      text: `${howFar} Would you like to finish without the clock?`,
      buttons: [
        { icon: 'play', text: 'Finish it', isMain: true, onClick: () => game.setActivity(null) },
        testRun.hasNextRound
          ? { icon: 'right', text: 'Next puzzle', onClick: () => mode.skipRound() }
          : { icon: 'close', text: 'Stop here', onClick: () => mode.end() },
      ],
    });
  }

  turned({ move }) {
    if (move) this.mode.game.setActivity(null);
  }

  looked() {}

  close() {}
}
