// Free play: mixing up a cube, starting again, and the card when it is solved.

import { Puzzle } from '../engine/puzzle.js';
import { createScramble } from '../engine/scramble.js';
import { timeToText } from '../engine/stopwatch.js';
import { ask, isCardOpen, openCard } from './cards.js';
import { showGuide } from './guide.js';
import { turnsToText } from './home-screen.js';

const find = (id) => document.getElementById(id);

export class FreePlay {
  constructor(game) {
    this.game = game;
  }

  async scramble() {
    if (await this.canReplace('Mix up a new cube?', 'Mix it up')) {
      this.replacePuzzle(createScramble(this.game.size));
    }
  }

  async newCube() {
    if (await this.canReplace('Start with a solved cube?', 'Start again')) this.replacePuzzle();
  }

  replacePuzzle(scrambleMoves) {
    this.game.setActivity(null);
    this.game.coach.leave(this.game.puzzle);
    const puzzle = new Puzzle(this.game.size);
    this.game.puzzle.clock.pause();
    this.game.puzzles.set(this.game.size, puzzle);
    this.game.picture.confetti.stop();
    this.game.player.dropWaitingTurns();
    this.game.player.open(puzzle.session, scrambleMoves);
  }

  /** Ask first if she would lose turns she has made on an unsolved cube. */
  async canReplace(title, yes) {
    if (this.game.puzzle.turns === 0 || this.game.puzzle.session.cube.isSolved()) return true;
    return ask({ title, yes, no: 'Keep playing', text: 'The turns you have made on this cube will be cleared.' });
  }

  async celebrate(puzzle, report) {
    this.game.sounds.solved();
    await this.game.picture.celebrate();
    // She may have moved on while the confetti was falling.
    if (this.game.screen === 'play' && this.game.puzzle === puzzle && !isCardOpen()) this.showSolved(puzzle, report);
  }

  async showSolved(puzzle, report) {
    const time = this.game.settings.showTimer ? ` in ${timeToText(puzzle.clock.milliseconds)}` : '';
    showGuide(find('solved-guide'), 'solved');
    find('solved-numbers').textContent = `${turnsToText(puzzle.solvedTurns)}${time}`;
    this.game.news.draw(find('solved-news'));
    this.game.coach.drawCard(find('solved-score'), report, 'solved-card');
    const answer = await openCard('solved-card');
    if (answer === 'again') this.scramble();
    if (answer === 'practice') this.game.coach.practise(report.card.nextStep.practice);
    if (answer === 'review') {
      this.game.openReview(report, () => { this.game.showScreen('play'); this.showSolved(puzzle, report); });
    }
    if (answer === 'home') this.game.showScreen('home');
  }
}
