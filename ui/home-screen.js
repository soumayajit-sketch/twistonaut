// The first screen: Zib says hello, and she picks a cube.

import { cubeList } from '../builder/cube-list.js';
import { ALL_LEVELS, placeOfLevel } from '../lessons/worlds.js';
import { fillButton } from './icons.js';
import { showGuide } from './guide.js';

const find = (id) => document.getElementById(id);

export class HomeScreen {
  constructor({ onPlay, onLevels, onDaily, onChallenge, onReport, onNotebook, onPrizes, onLab, onPlayers, onSettings }) {
    this.onPlay = onPlay;
    fillButton(find('home-settings'), 'settings', 'Settings');
    find('home-settings').addEventListener('click', onSettings);
    fillButton(find('home-challenge'), 'clock', 'Time Challenge');
    find('home-challenge').addEventListener('click', onChallenge);
    find('home-daily').addEventListener('click', onDaily);
    fillButton(find('home-prizes'), 'medal', 'My prizes');
    find('home-prizes').addEventListener('click', onPrizes);
    fillButton(find('home-report'), 'chart', 'My progress');
    find('home-report').addEventListener('click', onReport);
    fillButton(find('home-notebook'), 'book', 'Notebook');
    find('home-notebook').addEventListener('click', onNotebook);
    fillButton(find('home-lab'), 'lab', "Builder's Lab");
    find('home-lab').addEventListener('click', onLab);
    find('home-player').addEventListener('click', onPlayers);
    find('home-levels').addEventListener('click', onLevels);
    find('home-play').addEventListener('click', () => onPlay(this.size));
  }

  /** `level` is { level, isUnderWay }, or null when every level is done. */
  show({ puzzles, size, level, playerName, canSwitch, isDailyDone }) {
    this.size = size;
    fillButton(find('home-player'), 'player', playerName);
    find('home-player').hidden = !canSwitch;
    find('home-player').setAttribute('aria-label', `Player: ${playerName}. Change player`);
    fillButton(find('home-levels'), 'map', describeLevel(level));
    fillButton(find('home-daily'), isDailyDone ? 'tick' : 'calendar', isDailyDone ? 'Daily puzzle: done!' : 'Daily puzzle');
    const current = puzzles.get(size);
    fillButton(find('home-play'), 'scramble', current.isUnderWay ? `Carry on with ${size}×${size}` : `Free play ${size}×${size}`);
    const hasPlayed = level?.level !== ALL_LEVELS[0] || level.isUnderWay || [...puzzles.values()].some((puzzle) => puzzle.session.done.length > 0);
    showGuide(find('home-guide'), hasPlayed ? 'welcomeBack' : 'hello');
    find('home-cubes').replaceChildren(...cubeList.list.map((cube) => this.createCard(cube, puzzles.get(cube.size))));
    find('home-cubes').classList.toggle('four', cubeList.list.length > 3);
  }

  createCard({ size, name }, puzzle) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'cube-card';
    card.append(...[
      ['size', `${size}×${size}`], ['name', name], ['progress', describe(puzzle)],
    ].map(([className, text]) => {
      const line = document.createElement('span');
      line.className = className;
      line.textContent = text;
      return line;
    }));
    card.addEventListener('click', () => this.onPlay(size));
    return card;
  }
}

function describeLevel(next) {
  if (!next) return 'Every level is done!';
  const name = placeOfLevel(next.level);
  return next.isUnderWay ? `Carry on: ${name}` : name;
}

function describe(puzzle) {
  if (puzzle.isSolved) return 'Solved!';
  if (puzzle.hasGoal) return `Mixed up, ${turnsToText(puzzle.turns)}`;
  return puzzle.turns > 0 ? `Free play, ${turnsToText(puzzle.turns)}` : 'Ready to twist';
}

export function turnsToText(turns) {
  return `${turns} ${turns === 1 ? 'turn' : 'turns'}`;
}
