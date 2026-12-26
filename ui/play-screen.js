// The buttons and words around the cube while she plays.

import { SIZES_TO_PLAY } from '../builder/cube-list.js';
import { turnsToText } from './home-screen.js';
import { fillButton } from './icons.js';
import { MovePanel } from './move-panel.js';

const TOOLS = [
  ['scramble', 'Scramble'], ['undo', 'Undo'], ['redo', 'Redo'], ['hint', 'Hint'],
  ['straighten', 'Straighten'], ['newCube', 'New cube'], ['again', 'New puzzle'],
];
const find = (id) => document.getElementById(id);

export class PlayScreen {
  /** `actions` has a function for every tool and button on the screen. */
  constructor(actions) {
    this.panel = new MovePanel({ onTurn: actions.turnSeen, onPoint: actions.pointOut });
    for (const [name, text] of TOOLS) find('tools').append(createButton(`tool-${name}`, name, text, actions[name]));
    for (const [name, text] of [['home', 'Home'], ['map', 'Map'], ['stop', 'Stop'], ['pause', 'Pause'], ['help', 'Help'], ['settings', 'Settings']]) {
      fillButton(find(`play-${name}`), name, text);
      find(`play-${name}`).addEventListener('click', actions[name]);
    }
    find('sizes').append(...SIZES_TO_PLAY.map((size) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = `${size}×${size}`;
      button.dataset.size = size;
      button.addEventListener('click', () => actions.chooseSize(size));
      return button;
    }));
    // A clicked button would keep the keyboard, and Space would press it again
    // instead of pausing. Choosing a button with Tab still works.
    find('play-screen').addEventListener('mousedown', (event) => {
      if (event.target.closest('button')) event.preventDefault();
    });
  }

  showSize(size) {
    this.size = size;
    this.panel.showSize(size);
    for (const button of find('sizes').children) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.size) === size));
    }
  }

  /** Levels and free play need different tools. `stage` is null in free play. */
  showTools({ stage, hasHints, canHint, isDaily, isMine }) {
    const isTest = stage === 'test';
    const isAlone = stage === 'alone';
    find('play-screen').classList.toggle('in-level', stage !== null);
    find('play-screen').classList.toggle('writing', stage === 'write');
    for (const id of ['sizes', 'tool-scramble', 'tool-newCube']) find(id).hidden = stage !== null;
    find('play-home').hidden = stage !== null && !isDaily;
    find('play-map').hidden = stage === null || isTest || isDaily;
    if (this.isMine !== isMine) fillButton(find('play-map'), isMine ? 'lab' : 'map', isMine ? 'Lab' : 'Map');
    this.isMine = isMine;
    find('play-stop').hidden = !isTest;
    find('tool-again').hidden = !isAlone;
    find('tool-again').lastChild.textContent = isDaily || isMine ? 'Start again' : 'New puzzle';
    find('tool-hint').hidden = !hasHints;
    find('turn-count').hidden = ['write', 'show'].includes(stage); // Writing and watching are not about turns.
    find('tool-hint').disabled = !canHint;
  }

  showPuzzle(puzzle, { showTimer, goal, target }) {
    const { session } = puzzle;
    find('goal').textContent = goal ?? (puzzle.isSolved ? 'Solved!' : puzzle.hasGoal ? 'Solve the cube' : 'Free play');
    find('turn-count').textContent = turnsToText(puzzle.turns) + (target ? `, target ${target}` : '');
    find('timer').hidden = !showTimer || !puzzle.hasGoal;
    find('tool-undo').disabled = session.done.length === 0;
    find('tool-redo').disabled = session.undone.length === 0;
  }

  /** Near the end of a timed test the clock turns amber, and its words say so too. */
  showTime({ text, isNearly = false }) {
    if (find('timer').textContent !== text) find('timer').textContent = text;
    find('timer').classList.toggle('nearly', isNearly);
  }

  say(text) {
    find('last-turn').textContent = text;
  }
}

function createButton(id, icon, text, onClick) {
  const button = document.createElement('button');
  button.id = id;
  fillButton(button, icon, text);
  button.addEventListener('click', onClick);
  return button;
}
