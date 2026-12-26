// What she can do in the Builder's Lab: play her own levels, watch patterns, try
// out moves, and use her own keyboard shortcuts. The page itself is in lab-screen.js.

import { moveToText } from '../engine/notation.js';
import { invertMoves } from '../engine/move.js';
import { Puzzle } from '../engine/puzzle.js';
import { readMoves } from '../builder/move-checks.js';
import { showNotice } from './notices.js';
import { WatchPlayer } from './watch-player.js';

const find = (id) => document.getElementById(id);

export class LabMode {
  constructor(game, table) {
    this.game = game;
    this.table = table;
  }

  /** Play one of her own levels, or carry on with it. */
  play(level) {
    const { levels, run } = this.game;
    if (run?.level === level) levels.resume();
    else levels.startAlone(level, 'normal');
  }

  /** Zib makes the moves on a solved cube. `moves` are real moves, as she sees them from the front. */
  watch({ name, size, moves }) {
    const { game, table } = this;
    const puzzle = new Puzzle(size);
    game.enterRound({ level: { title: name, goal: name, size, isMine: true }, stage: 'show', puzzle });
    game.start(new WatchPlayer({
      table,
      session: puzzle.session,
      items: moves.map((move) => ({ move, title: name, text: describeTurn(moveToText(move, size)) })),
      intro: 'We begin with a solved cube. Press Play, or go one step at a time.',
      outro: 'There it is! Drag the sky to look at it from all sides.',
      closeText: "Builder's Lab",
      onClose: () => game.showScreen('lab'),
    }));
  }

  listen(tune) {
    const { settings, sounds } = this.game;
    if (settings.soundVolume === 0) showNotice('The sound is off. You can turn it up in Settings.');
    sounds.playTune(tune);
  }

  /** The files are read when the page opens, so we open it again and come back to the Lab. */
  readFilesAgain() {
    this.game.autosave();
    window.location.hash = 'lab';
    window.location.reload();
  }

  /** She pressed the key of one of her own shortcuts. */
  runShortcut({ moves, button }, isBackwards) {
    const { game } = this;
    if (game.isShow) return;
    if (button) { pressButton(button); return; }
    if (game.challenge.isOn) { game.playScreen.say('Your own shortcuts take a rest during a test.'); return; }
    const { size } = game.puzzle.session.cube;
    const { moves: turns, problem } = readMoves(moves, size);
    if (problem) { game.playScreen.say(`The moves of this key do not fit a ${size}×${size}.`); return; }
    for (const turn of isBackwards ? invertMoves(turns) : turns) game.turnSeen(moveToText(turn, size));
  }
}

/** True once, right after the files were read again. */
export function wasInLab() {
  if (window.location.hash !== '#lab') return false;
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  return true;
}

const SIDES = { U: 'top', D: 'bottom', L: 'left', R: 'right', F: 'front', B: 'back' };
const ENDINGS = { '': 'turns clockwise', "'": 'turns the other way', 2: 'turns twice' };

/** "R'" becomes "The right side turns the other way." */
export function describeTurn(name) {
  const [, layers, letter, wide, ending] = /^([\d-]*)([A-Za-z])(w?)([2']?)$/.exec(name);
  const side = SIDES[letter];
  const what = !side ? (/[xyz]/.test(letter) ? 'The whole cube' : 'The middle layer')
    : wide ? `The ${side} side, together with the layer next to it,`
      : layers ? `A layer inside, next to the ${side} side,` : `The ${side} side`;
  return `${what} ${ENDINGS[ending]}.`;
}

/** As if she had clicked it. Some buttons are not there in a level, and then the key does nothing. */
function pressButton(name) {
  const button = find(`tool-${name}`) ?? find(`play-${name}`);
  if (!button.hidden && !button.disabled) button.click();
}
