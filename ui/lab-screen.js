// The Builder's Lab: what is in the files of my-stuff, whether they work, and a
// place to try things out. Changing the files happens in a text editor.

import { cubeList } from '../builder/cube-list.js';
import { levelList } from '../builder/level-list.js';
import { messageList } from '../builder/message-list.js';
import { readMoves } from '../builder/move-checks.js';
import { patternList } from '../builder/pattern-list.js';
import { shortcutList } from '../builder/shortcut-list.js';
import { tuneList } from '../builder/tune-list.js';
import { countOf } from '../coach/words.js';
import { badgeList } from '../prizes/badge-list.js';
import { themeList } from '../prizes/theme-list.js';
import { wordLists } from '../words/word-maker.js';
import { showGuide } from './guide.js';
import { createIcon, fillButton } from './icons.js';
import { make, makeButton } from './make.js';
import { createStars } from './stars.js';

const FIRST_TRY = { moves: "R U R' U'", size: 3 };
const find = (id) => document.getElementById(id);

export class LabScreen {
  /** `actions` are { onBack, onReload, onGuide, onPlay, onWatch, onListen, onPrizes }. */
  constructor(actions) {
    this.actions = actions;
    this.size = FIRST_TRY.size;
    const buttons = [
      ['back', 'back', 'Back', actions.onBack],
      ['missions', 'pencil', 'Missions', () => actions.onGuide('missions')],
      ['how', 'help', 'How the game works', () => actions.onGuide('how')],
      ['reload', 'again', 'Look at my files again', actions.onReload],
      ['try-button', 'play', 'Show me', () => this.tryMoves()],
    ];
    for (const [name, icon, text, onClick] of buttons) {
      fillButton(find(`lab-${name}`), icon, text);
      find(`lab-${name}`).addEventListener('click', onClick);
    }
    // Inside another web page, the files are not on her computer.
    find('lab-note').hidden = window.self === window.top;
    find('lab-moves').value = FIRST_TRY.moves;
    find('lab-moves').addEventListener('keydown', ({ key }) => key === 'Enter' && this.tryMoves());
    this.drawSizes();
  }

  drawSizes() {
    find('lab-sizes').replaceChildren(...cubeList.list.map(({ size }) => {
      const button = makeButton({ text: `${size}×${size}`, onClick: () => { this.size = size; this.drawSizes(); } });
      button.setAttribute('aria-pressed', String(size === this.size));
      return button;
    }));
  }

  /** Zib shows her moves, or says kindly what he does not understand. */
  tryMoves() {
    const { moves, problem } = readMoves(find('lab-moves').value, this.size);
    find('lab-answer').textContent = problem ? `Hmm. ${problem}` : '';
    if (moves) this.actions.onWatch({ name: 'Your moves', size: this.size, moves });
  }

  show({ progress, run }) {
    showGuide(find('lab-guide'), 'lab');
    find('lab-answer').textContent = '';
    find('lab-files').replaceChildren(...this.describeFiles(progress, run).map(drawFile));
  }

  /** One entry for each file: its name, what is in it, its problems, and something to look at. */
  describeFiles(progress, run) {
    const { onPlay, onWatch, onListen, onPrizes } = this.actions;
    const toPrizes = (text) => makeButton({ icon: 'medal', text, onClick: onPrizes });
    const { lists } = messageList;
    return [
      {
        file: 'levels', count: countOf(levelList.list.length, 'level'), of: 'of your own', problems: levelList.problems,
        content: drawRows(levelList.list, (level) => [
          level.title, level.hints === 'words' ? `a sentence on the ${sizeText(level)}` : `${sizeText(level)}`,
          createStars(progress.of(level.id).stars),
          makeButton({ icon: 'play', text: run?.level === level ? 'Carry on' : 'Play', onClick: () => onPlay(level) }),
        ]),
      },
      {
        file: 'patterns', count: countOf(patternList.list.length, 'pattern'), of: 'for a solved cube', problems: patternList.problems,
        content: drawRows(patternList.list, (pattern) => [
          pattern.name, sizeText(pattern), null, makeButton({ icon: 'watch', text: 'Watch', onClick: () => onWatch(pattern) }),
        ]),
      },
      {
        file: 'sounds', count: countOf(tuneList.list.length, 'tune'), of: 'to celebrate', problems: tuneList.problems,
        content: drawRows(tuneList.list, (tune) => [
          tune.name, countOf(tune.notes.length, 'note'), null, makeButton({ icon: 'sound', text: 'Listen', onClick: () => onListen(tune) }),
        ]),
      },
      {
        file: 'messages', count: countOf(Object.values(lists).flat().length, 'message'), of: 'from Zib', problems: messageList.problems,
        content: drawMore('Read them all', Object.entries(lists).map(([name, texts]) => (
          make('div', 'lines', make('b', '', name), ...texts.map((text) => make('p', '', text)))))),
      },
      {
        file: 'themes', count: countOf(themeList.list.length, 'theme'), of: 'for the cube', problems: themeList.problems,
        content: [drawNames(themeList.list), toPrizes('See the themes')],
      },
      {
        file: 'badges', count: countOf(badgeList.list.length, 'badge'), of: 'to earn', problems: badgeList.problems,
        content: [toPrizes('See the badges')],
      },
      {
        file: 'words', count: countOf(countPuzzles(wordLists.lists), 'puzzle'), of: 'for the Word Cube', problems: wordLists.problems,
        content: drawMore('How many are in each list', Object.entries(wordLists.lists).map(([name, { easy, medium, hard }]) => (
          make('p', '', make('b', '', name), ` easy ${easy.length}, medium ${medium.length}, hard ${hard.length}`)))),
      },
      {
        file: 'shortcuts', count: countOf(shortcutList.list.length, 'shortcut'), of: 'for the keyboard', problems: shortcutList.problems,
        content: drawRows(shortcutList.list, ({ key, name, moves, button }) => [
          name, moves ?? `the button "${button}"`, make('kbd', '', key.toUpperCase()), null]),
      },
      {
        file: 'cubes', count: countOf(cubeList.list.length, 'cube'), of: 'on the Home screen', problems: cubeList.problems,
        content: drawRows(cubeList.list, ({ size, name }) => [
          name, size > 4 ? `${size}×${size}. Zib has no lessons and no hints for it yet` : `${size}×${size}`, null, null]),
      },
    ];
  }
}

const sizeText = ({ size }) => `${size}×${size}`;
const countPuzzles = (lists) => Object.values(lists).flatMap(Object.values).flat().length;

function drawFile({ file, count, of, problems, content }) {
  const isFine = problems.length === 0;
  const state = make('span', `state ${isFine ? 'fine' : 'care'}`, createIcon(isFine ? 'tick' : 'pencil'), isFine ? 'Ready' : 'Needs a little care');
  return make('li', 'file',
    make('div', 'file-top', make('h3', '', `${count} ${of}`), state),
    make('code', '', `my-stuff/${file}.js`),
    isFine ? null : make('ul', 'problems', ...problems.map((problem) => make('li', '', problem))),
    ...content);
}

/** Each row is a name, a few words about it, something small, and a button. */
function drawRows(list, describe) {
  return [make('ul', 'rows', ...list.map((item) => {
    const [name, about, extra, button] = describe(item);
    button?.setAttribute('aria-label', `${button.textContent}: ${name}`);
    return make('li', '', make('span', 'words', make('b', '', name), make('span', '', about)), extra, button);
  }))];
}

const drawNames = (list) => make('p', 'quiet', list.map(({ name }) => name).join(', '));
const drawMore = (title, parts) => [make('details', '', make('summary', '', title), ...parts)];
