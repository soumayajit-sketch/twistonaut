// The Sentence notebook: every sentence she saved in the Free Writer.

import { ask } from './cards.js';
import { fillButton } from './icons.js';
import { make, makeButton } from './make.js';

const find = (id) => document.getElementById(id);
const dayName = (time) => new Date(time).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' });

export class NotebookScreen {
  constructor({ onBack, onWrite, onChange }) {
    this.onChange = onChange;
    fillButton(find('notebook-back'), 'back', 'Back');
    find('notebook-back').addEventListener('click', onBack);
    fillButton(find('notebook-write'), 'pencil', 'Write a new one');
    find('notebook-write').addEventListener('click', onWrite);
  }

  show(notebook, { canWrite }) {
    Object.assign(this, { notebook, canWrite });
    find('notebook-write').hidden = !canWrite;
    const sentences = [...notebook.sentences].reverse(); // The newest one first.
    find('notebook-empty').hidden = sentences.length > 0;
    find('notebook-list').replaceChildren(...sentences.map((sentence) => this.drawSentence(sentence)));
  }

  drawSentence({ id, text, madeAt }) {
    const remove = makeButton({ icon: 'close', text: 'Delete', onClick: () => this.remove(id, text) });
    remove.setAttribute('aria-label', `Delete: ${text}`);
    return make('li', '', make('span', 'words', make('b', '', text), make('span', '', dayName(madeAt))), remove);
  }

  async remove(id, text) {
    if (!await ask({ title: 'Delete this sentence?', text, yes: 'Delete it', no: 'Keep it' })) return;
    this.notebook.remove(id);
    this.onChange();
    this.show(this.notebook, this);
    find('notebook-back').focus();
  }
}
