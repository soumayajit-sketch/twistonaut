// The Time Challenge screen: choose a cube, then one of the five tests.

import { CHALLENGE_CUBES, TESTS, isChallengeOpen, isPuzzleOpen, puzzlesFor } from '../challenge/tests.js';
import { placeOfLevel } from '../lessons/worlds.js';
import { createIcon, fillButton } from './icons.js';
import { make, makeButton } from './make.js';

const find = (id) => document.getElementById(id);

export class ChallengeScreen {
  constructor({ onBack, onChoose, onPlayAnything }) {
    this.onChoose = onChoose;
    this.cube = CHALLENGE_CUBES[0];
    fillButton(find('challenge-back'), 'home', 'Home');
    find('challenge-back').addEventListener('click', onBack);
    find('challenge-anything').addEventListener('change', (event) => onPlayAnything(event.target.checked));
  }

  show(progress) {
    const isOpen = isChallengeOpen(progress);
    find('challenge-locked').hidden = isOpen;
    find('challenge-anything').checked = progress.playAnything;
    find('challenge-cubes').replaceChildren(...CHALLENGE_CUBES.map((cube) => {
      const button = makeButton({ text: cube.name, onClick: () => { this.cube = cube; this.show(progress); this.focusOn(cube); } });
      button.setAttribute('aria-pressed', String(cube === this.cube));
      return button;
    }));
    find('challenge-tests').replaceChildren(...TESTS.map((test, i) => make('li', '', this.createTest(test, i + 1, progress, isOpen))));
  }

  focusOn(cube) {
    find('challenge-cubes').children[CHALLENGE_CUBES.indexOf(cube)].focus();
  }

  createTest(test, number, progress, isOpen) {
    const puzzles = puzzlesFor(test, this.cube);
    const canPlay = isOpen && puzzles.some((puzzle) => isPuzzleOpen(progress, puzzle));
    const words = make('span', 'words', make('span', 'title', test.name), make('span', 'state', test.about));
    if (!canPlay && isOpen) {
      const state = make('span', 'state', createIcon('lock'), `First finish ${placeOfLevel(puzzles[0].level)}`);
      words.append(state);
    }
    const button = make('button', 'level', make('span', 'number', String(number)), words);
    button.type = 'button';
    button.disabled = !canPlay;
    button.dataset.test = test.id;
    button.addEventListener('click', () => this.onChoose(test, this.cube));
    return button;
  }
}
