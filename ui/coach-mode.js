// The Mistake Coach in the game: it saves every game to her history, shows the
// scorecard, gives a small card after a stage, and opens the review.

import { analyse } from '../coach/analyse.js';
import { makeGameRecord } from '../coach/game-record.js';
import { makeScorecard } from '../coach/scorecard.js';
import { goalOf } from '../coach/stages.js';
import { adviceFrom, describeMoment, praiseStage, stageName } from '../coach/words.js';
import { fillWords } from '../lessons/words.js';
import { findLevel } from '../lessons/worlds.js';
import { methodFor } from '../solver/methods.js';
import { drawScorecard } from './scorecard-view.js';
import { WatchPlayer } from './watch-player.js';

const REALLY_TRIED = 4; // turns

/** The names of the stages that get a card. The last one ends the level, so it has the big card. */
const partsOf = ({ level }) => (level.isBoss ? methodFor(level.size).stages.slice(0, -1).map(({ name }) => name) : []);

export class CoachMode {
  constructor(game, table) {
    this.game = game;
    this.table = table;
  }

  // ---- Saving games ----

  /** Save a finished game. Returns { game, analysis, card } for the scorecard. */
  finish(puzzle, run = null) {
    const { history, settings } = this.game;
    const game = makeGameRecord({ puzzle, run, result: 'solved', showsTime: settings.showTimer || Boolean(run?.test) });
    history.add(game);
    return this.lookAt(game);
  }

  /** She starts something new in the middle of a game. If she really tried, we keep it. */
  leave(puzzle, run = null) {
    if (!puzzle.isUnderWay || puzzle.turns < REALLY_TRIED) return;
    this.game.history.add(makeGameRecord({ puzzle, run, result: 'stopped', showsTime: this.game.settings.showTimer }));
  }

  /** A timed test that she stopped always counts, even after one turn. */
  keepStopped(puzzle, run) {
    const game = makeGameRecord({ puzzle, run, result: 'stopped', showsTime: true });
    this.game.history.add(game);
    return this.lookAt(game);
  }

  /** Everything about one game. Her change is always compared with the games before it. */
  lookAt(game) {
    const { games } = this.game.history;
    const upToThen = [...games.filter(({ id, finishedAt }) => id !== game.id && finishedAt <= game.finishedAt), game];
    const analysis = analyse(game);
    return { game, analysis, card: makeScorecard(analysis, game, upToThen) };
  }

  /** Words with the colours of the side she built first. */
  wordsFor({ layer }) {
    return (text) => fillWords(text, this.game.spokenTheme, layer);
  }

  /** The scorecard inside the card `id`. Its next step closes that card with an answer. */
  drawCard(box, report, id) {
    const close = (answer) => () => document.getElementById(id).close(answer);
    drawScorecard(box, { ...report, words: this.wordsFor(report.analysis), onPractice: close('practice'), onAgain: close('again') });
  }

  // ---- Practice ----

  /** Open the exact practice. If she has not done that level yet, she can choose the lesson first. */
  practise({ level: id, difficulty }) {
    const { levels, progress } = this.game;
    const level = findLevel(id);
    if (progress.isDone(id)) return levels.startAlone(level, difficulty);
    this.game.showScreen('map');
    return levels.choose(level);
  }

  // ---- After a stage ----

  /** Remember which stages are done already, so each one gets its card only once. */
  watchRun(run) {
    const states = analyse(makeGameRecord({ puzzle: run.puzzle, run, result: 'stopped', showsTime: true })).states;
    this.reached = new Set(partsOf(run).filter((name) => states.some(goalOf(name, run.level.size))));
  }

  /** In a level with several stages, a small card comes after each one. */
  turned() {
    const { round, roundRun: run, puzzle, activity } = this.game;
    if (round?.stage !== 'alone' || puzzle.isSolved) return;
    const { cube } = puzzle.session;
    // One turn can finish two stages. Then the card is about the later one.
    const names = partsOf(run).filter((each) => !this.reached.has(each) && goalOf(each, cube.size)(cube));
    if (names.length === 0) return;
    const name = names.at(-1);
    names.forEach((each) => this.reached.add(each));
    // Zib is still talking about a hint, so this is not the moment for a card.
    if (activity && activity.hinter?.state.kind !== 'resting') return;
    const record = makeGameRecord({ puzzle, run, result: 'stopped', showsTime: true });
    const analysis = analyse(record);
    const stage = analysis.stages.find((each) => each.name === name);
    if (stage) this.game.start(new StepCard({ coach: this, analysis, stage }));
  }

  /** Play a moment again: her turns, or the better way if there is one. */
  replay(analysis, moment, onClose) {
    const { game, table } = this;
    const words = this.wordsFor(analysis);
    const { title, text } = describeMoment(moment);
    const hasBetter = moment.better.length > 0;
    const moves = hasBetter ? moment.better : analysis.steps.slice(moment.from, moment.to).map(({ move }) => move);
    game.start(new WatchPlayer({
      table,
      session: game.puzzle.session,
      cube: analysis.states[moment.from],
      items: moves.map((move) => ({ move, title: hasBetter ? 'Another way' : 'Your turns', text: words(title) })),
      intro: words(text),
      outro: hasBetter ? 'And that is the other way. Your own cube is waiting for you.' : words(text),
      closeText: 'My cube',
      onClose,
    }));
  }
}

/** A small card in Zib's bar. It goes away by itself as soon as she turns again. */
class StepCard {
  constructor({ coach, analysis, stage }) {
    Object.assign(this, { coach, analysis, stage, game: coach.game });
    this.isNote = true;
  }

  begin() {
    const { coach, analysis, stage, game } = this;
    const words = coach.wordsFor(analysis);
    const moment = analysis.moments.find((each) => each.stage === stage.name);
    const done = () => game.setActivity(null);
    const [praise] = praiseStage(stage, analysis);
    coach.table.bar.show({
      title: words(`Done: ${stageName(stage)}!`),
      text: words(moment ? `${praise} One idea: ${adviceFrom(moment)}` : praise),
      buttons: [
        { icon: 'right', text: 'Carry on', isMain: true, onClick: done },
        ...(moment ? [{ icon: 'watch', text: 'Show me', onClick: () => coach.replay(analysis, moment, done) }] : []),
      ],
    });
  }

  turned({ move }) {
    if (move) this.game.setActivity(null);
  }

  looked() {}

  close() {}
}
