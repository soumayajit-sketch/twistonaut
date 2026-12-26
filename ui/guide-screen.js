// Shows the two guides of the Builder's Lab as pages in the game. They are the
// same files that she can open in the game folder.

import { readGuide, readPieces } from '../builder/read-guide.js';
import { fillButton } from './icons.js';
import { make } from './make.js';

const GUIDES = {
  missions: { title: 'Missions', file: 'BUILD-IT-YOURSELF.md' },
  how: { title: 'How the game works', file: 'HOW-IT-WORKS.md' },
};
const find = (id) => document.getElementById(id);

export class GuideScreen {
  constructor({ onBack }) {
    fillButton(find('guide-back'), 'back', 'Back');
    find('guide-back').addEventListener('click', onBack);
  }

  async show(name) {
    const { title, file } = GUIDES[name];
    find('guide-title').textContent = title;
    if (this.shown === name) return; // She comes back to where she was reading.
    find('guide-content').replaceChildren();
    this.shown = name;
    try {
      const answer = await fetch(file);
      const text = await answer.text();
      if (this.shown !== name) return; // She has opened the other guide by now.
      if (!answer.ok) throw new Error(`${file} is not here.`);
      find('guide-content').replaceChildren(...drawParts(readGuide(text)));
      find('guide-panel').scrollTop = 0;
    } catch {
      this.shown = null;
      find('guide-content').replaceChildren(make('p', '', `I cannot open this page here. It is the file ${file} in the game folder.`));
    }
  }
}

function drawParts(parts) {
  return parts.filter(({ kind, level }) => kind !== 'title' || level > 1).map(drawPart); // The screen has its own big title.
}

function drawPart(part) {
  const { kind, text } = part;
  if (kind === 'title') return make(part.level === 2 ? 'h3' : 'h4', '', ...drawPieces(text));
  if (kind === 'code') return drawCode(text);
  if (kind === 'picture') return drawPicture(part);
  if (kind === 'list' || kind === 'steps') return make(kind === 'list' ? 'ul' : 'ol', '', ...part.items.map((item) => make('li', '', ...drawPieces(item))));
  if (kind === 'more') return make('details', '', make('summary', '', part.title), ...drawParts(part.parts));
  return make('p', '', ...drawPieces(text));
}

function drawCode(text) {
  const code = make('pre', '', make('code', '', text));
  code.tabIndex = 0; // So that a long line can be scrolled with the keyboard.
  return code;
}

function drawPicture({ words, file }) {
  const picture = make('img');
  picture.src = file;
  picture.alt = words;
  return picture;
}

const drawPieces = (text) => readPieces(text).map(({ kind, text: words }) => (kind === 'plain' ? words : make(kind, '', words)));
