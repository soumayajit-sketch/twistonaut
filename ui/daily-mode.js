// The daily puzzle: its card, playing it, and the card at the end. Which puzzle
// belongs to which day is decided in lessons/daily.js.

import { countOf } from '../coach/words.js';
import { dayOf } from '../coach/report.js';
import { timeToText } from '../engine/stopwatch.js';
import { findDailyLevel } from '../lessons/daily.js';
import { isCardOpen, openCard } from './cards.js';
import { showGuide } from './guide.js';
import { turnsToText } from './home-screen.js';
import { fillDoneCard, setAnswers } from './level-cards.js';

const find = (id) => document.getElementById(id);
const today = () => dayOf(Date.now());

export class DailyMode {
  constructor(game, table) {
    this.game = game;
    this.table = table;
  }

  get isDoneToday() {
    return this.game.daily.isDone(today());
  }

  /** The card with today's puzzle. */
  async choose() {
    const { daily } = this.game;
    const day = today();
    const isDone = daily.isDone(day);
    find('daily-date').textContent = new Date().toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' });
    find('daily-goal').textContent = `${findDailyLevel(day).goal}.`;
    find('daily-text').textContent = isDone
      ? 'You finished this one today. Tomorrow there is a new one.'
      : 'There is a new small puzzle every day. Come whenever you like, because nothing gets lost.';
    find('daily-count').textContent = daily.count > 0 ? `You have finished ${countOf(daily.count, 'daily puzzle')} so far.` : '';
    showGuide(find('daily-guide'), 'daily');
    setAnswers('daily-buttons', [
      ['play', daily.isUnderWay(day) ? 'Carry on' : isDone ? 'Play it again' : 'Play'],
      ['', 'Not now'],
    ]);
    if (await openCard('daily-card') === 'play') this.enter(daily.open(day));
  }

  enter(run) {
    const { level, puzzle, goal } = run;
    this.game.enterRound({ level, stage: 'alone', run, puzzle, goal });
    this.game.coach.watchRun(run);
  }

  /** The same puzzle from its beginning. */
  startAgain() {
    const { daily } = this.game;
    this.enter(daily.startAgain(daily.day));
  }

  async solved() {
    const { game } = this;
    const { round } = game;
    const { run } = round;
    const report = game.coach.finish(run.puzzle, run);
    game.daily.finish();
    game.news.check(report.game);
    this.table.sounds.solved();
    await this.table.picture.celebrate();
    if (game.screen === 'play' && game.round === round && !isCardOpen()) this.showDone(run, report);
  }

  async showDone(run, report) {
    const { game } = this;
    const time = game.settings.showTimer ? ` in ${timeToText(run.puzzle.clock.milliseconds)}` : '';
    fillDoneCard({
      title: 'Daily puzzle done!',
      stars: run.stars,
      message: run.stars > 0 ? 'dailyDone' : 'zibDidIt',
      numbers: `${turnsToText(run.puzzle.solvedTurns)}${time}`,
      tip: `That makes ${countOf(game.daily.count, 'daily puzzle')}. There is a new one tomorrow.`,
      answers: [['home', 'Home'], ['again', 'Play it again'], ['review', 'Look back at my turns']],
    });
    game.news.draw(find('done-news'));
    const answer = await openCard('done-card');
    if (answer === 'again') this.startAgain();
    if (answer === 'review') game.openReview(report, () => { game.showScreen('play'); this.showDone(run, report); });
    if (answer === 'home') game.showScreen('home');
  }
}
