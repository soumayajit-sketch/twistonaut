// The map: every world with its levels and stars.

import { fillButton, createIcon } from './icons.js';
import { createStars } from './stars.js';

const find = (id) => document.getElementById(id);

export class MapScreen {
  constructor({ worlds, words, onBack, onChoose, onPlayAnything }) {
    Object.assign(this, { worlds, words, onChoose });
    this.allLevels = worlds.flatMap(({ levels }) => levels);
    fillButton(find('map-back'), 'home', 'Home');
    find('map-back').addEventListener('click', onBack);
    find('play-anything').addEventListener('change', (event) => onPlayAnything(event.target.checked));
  }

  /**
   * Without a chosen world she stays where she was, as long as there is something
   * new to do. Otherwise she sees the world with her next level.
   */
  show({ progress, run }, chosen = null) {
    const next = run?.level ?? progress.nextLevel(this.allLevels);
    const isUnfinished = this.world?.levels.some(({ id }) => !progress.isDone(id));
    const world = chosen ?? (isUnfinished && !run ? this.world : this.worlds.find(({ label }) => label === next?.world) ?? this.worlds.at(-1));
    find('map-title').textContent = world.title;
    find('play-anything').checked = progress.playAnything;
    find('worlds').replaceChildren(...this.worlds.map((each) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = each.tab;
      button.setAttribute('aria-pressed', each === world);
      button.addEventListener('click', () => {
        this.show({ progress, run }, each);
        find('worlds').children[this.worlds.indexOf(each)].focus();
      });
      return button;
    }));
    find('levels').replaceChildren(...world.levels.map((level) => {
      const item = document.createElement('li');
      item.append(this.createLevel(level, { progress, run, isNext: level.id === next?.id }));
      return item;
    }));
    this.world = world;
  }

  createLevel(level, { progress, run, isNext }) {
    const isOpen = progress.isOpen(this.allLevels, level.id);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'level';
    button.classList.toggle('next', isNext && isOpen);
    button.disabled = !isOpen;
    button.dataset.level = level.id;
    const words = document.createElement('span');
    words.className = 'words';
    words.append(createSpan('title', this.words(level.title)), this.createState(level, { isOpen, isUnderWay: run?.level === level, progress }));
    button.append(createSpan('number', level.number), words);
    button.addEventListener('click', () => this.onChoose(level));
    return button;
  }

  createState({ id, world, number }, { isOpen, isUnderWay, progress }) {
    if (!isOpen) {
      const { after } = this.worlds.find(({ label }) => label === world);
      const state = createSpan('state', number === 1 ? `Finish ${after} first` : `Finish level ${number - 1} first`);
      state.prepend(createIcon('lock'));
      return state;
    }
    if (isUnderWay) return createSpan('state', 'You are in the middle of this');
    return progress.isDone(id) ? createStars(progress.of(id).stars) : createSpan('state', 'Ready to play');
  }
}

function createSpan(className, text) {
  const span = document.createElement('span');
  span.className = className;
  span.textContent = text;
  return span;
}
