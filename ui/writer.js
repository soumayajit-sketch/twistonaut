// The Free Writer: she turns the cube, takes the rows she likes, and saves her
// own sentences. Zib asks a few questions, but he never judges a sentence.

import { readSide } from '../words/boxes.js';
import { addWords, removeLastWord, switchCapital, switchEnding } from '../words/draft.js';
import { make, makeButton } from './make.js';

const ROWS = ['Top', 'Middle', 'Bottom'];
const SIGNS = [['.', 'Full stop'], ['?', 'Question mark'], ['!', 'Exclamation mark']];
const QUESTIONS = ['Who?', 'Does what?', 'Capital letter?', 'Full stop?'];
const find = (id) => document.getElementById(id);

export class Writer {
  /** `words` is { boxes } for the cube. `notebook` keeps the draft and the finished sentences. */
  constructor({ table, words, notebook, onChange, onSave, onNewWords, onNotebook }) {
    Object.assign(this, { table, words, notebook, onChange, onSave });
    this.ticks = QUESTIONS.map((text) => {
      const tick = make('input');
      tick.type = 'checkbox';
      return make('label', '', tick, text);
    });
    this.actions = [
      makeButton({ icon: 'save', text: 'Save', isMain: true, onClick: () => this.save() }),
      makeButton({ icon: 'scramble', text: 'New words', onClick: onNewWords }),
      makeButton({ icon: 'book', text: 'Notebook', onClick: onNotebook }),
    ];
  }

  begin() {
    find('writer').hidden = false;
    find('writer-questions').replaceChildren(...this.ticks);
    find('writer-actions').replaceChildren(...this.actions);
    find('writer-signs').replaceChildren(
      this.makeSign('Aa', 'Capital letter at the beginning', switchCapital),
      ...SIGNS.map(([sign, name]) => this.makeSign(sign, name, (text) => switchEnding(text, sign))),
      this.makeSign('', 'Take the last word away', removeLastWord, 'undo'),
    );
    this.showRows();
    this.showDraft();
  }

  makeSign(text, name, change, icon = null) {
    const button = makeButton({ text, icon, onClick: () => this.useDraft(change(this.notebook.draft)) });
    button.setAttribute('aria-label', name);
    button.title = name;
    return button;
  }

  /** Three buttons that say what she can read on the front right now. */
  showRows() {
    const { player, picture: { spin } } = this.table;
    this.names = spin.names;
    const rows = readSide(player.session.cube.seenWith(spin.names), this.words.boxes, 'F').map((row) => row.map(({ text }) => text));
    find('writer-rows').replaceChildren(...rows.map((words, i) => {
      const button = makeButton({ text: words.join(' '), onClick: () => this.useDraft(addWords(this.notebook.draft, words)) });
      button.setAttribute('aria-label', `${ROWS[i]} row: ${words.join(' ')}`);
      button.disabled = addWords(this.notebook.draft, words) === this.notebook.draft;
      return button;
    }));
  }

  useDraft(text) {
    this.notebook.draft = text;
    this.showDraft();
    this.showRows();
    this.onChange();
  }

  showDraft(whenEmpty = 'Press a row to take its words.') {
    const { draft } = this.notebook;
    find('writer-draft').textContent = draft || whenEmpty;
    find('writer-draft').classList.toggle('empty', !draft);
    this.actions[0].disabled = !draft;
    for (const button of find('writer-signs').children) button.disabled = !draft;
  }

  save() {
    const text = this.notebook.draft;
    this.notebook.add(text);
    for (const label of this.ticks) label.firstChild.checked = false;
    this.useDraft('');
    this.showDraft('Saved in your notebook! Press a row to begin a new one.');
    this.onSave(text);
  }

  turned() {
    this.showRows();
  }

  /** The front changes when she rolls the cube. */
  looked() {
    const { spin } = this.table.picture;
    if (spin.names.U !== this.names.U || spin.names.F !== this.names.F) this.showRows();
  }

  close() {
    find('writer').hidden = true;
  }
}
