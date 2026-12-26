// Her notebook: the sentences she wrote, and the one she is still writing.

const MOST_LETTERS = 300; // A very long sentence is probably a damaged save.

export class Notebook {
  constructor(saved) {
    const isWhole = ({ id, text, madeAt }) => typeof id === 'string' && isSentence(text) && Number.isFinite(madeAt);
    this.sentences = (Array.isArray(saved?.sentences) ? saved.sentences : []).filter((each) => each && isWhole(each))
      .map(({ id, text, madeAt }) => ({ id, text, madeAt }));
    this.draft = typeof saved?.draft === 'string' ? saved.draft.slice(0, MOST_LETTERS) : '';
  }

  add(text, { id = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`, madeAt = Date.now() } = {}) {
    this.sentences.push({ id, text, madeAt });
    this.draft = '';
  }

  remove(id) {
    this.sentences = this.sentences.filter((each) => each.id !== id);
  }

  /** Put the sentences of a backup with the ones that are here. No sentence is lost or doubled. */
  merge(other) {
    const isHere = new Set(this.sentences.map(({ id }) => id));
    this.sentences = [...this.sentences, ...other.sentences.filter(({ id }) => !isHere.has(id))].sort((a, b) => a.madeAt - b.madeAt);
    this.draft ||= other.draft;
  }

  toSaveData() {
    return { sentences: this.sentences, draft: this.draft };
  }
}

const isSentence = (text) => typeof text === 'string' && text.trim() !== '' && text.length <= MOST_LETTERS;
