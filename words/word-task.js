// What she has to build on the Word Cube, and how far she is. It reads the
// engine's cube and knows nothing about the screen.
//
// A task is made of lines. A line is one row of boxes, such as S U N or
// I / love / space on the 3x3, and one more box on the 4x4:
//
//   { kind, carries, lines: [{ boxes, text, meaning }], sentence, boxes, isReal, isSecret, found }
//
//   kind       'rows': find the lines one after the other. A line that was found stays found
//              'story': all lines must be on the cube at the same time, each on a side of its own
//   carries    'letter' or 'word': what one box carries
//   sentence   what the words will become: texts, and numbers for the lines
//   boxes      the texts on the cube: see boxes.js
//   isReal     the texts turn with their boxes, and must stand upright in the end
//   isSecret   the harder challenge: she sees only the first letters

import { findWordPlan } from './word-plan.js';
import { WORD_SIZES, countBoxes, readSide } from './boxes.js';

const SIDES = ['F', 'R', 'B', 'L'];

export class WordTask {
  constructor(data) {
    const { kind, carries, lines, sentence, boxes, isReal = false, isSecret = false, found } = data;
    Object.assign(this, { kind, carries, lines, sentence, boxes, isReal, isSecret });
    this.found = lines.map((_, i) => found?.[i] === true);
    this.onFound = () => {}; // Hears the number of each line at the moment it is found.
  }

  /** 3 or 4: a line fills one row of the cube. */
  get size() {
    return this.lines[0].boxes.length;
  }

  get isStory() {
    return this.kind === 'story';
  }

  get isDone() {
    return this.found.every(Boolean);
  }

  /** Read the cube the way she sees it now. Returns the numbers of the lines that are new. */
  look(cube, names) {
    const seen = cube.seenWith(names);
    const fresh = this.lines.flatMap((_, i) => (!this.found[i] && this.findLine(seen, i) ? [i] : []));
    if (this.isStory) this.found = this.lines.map((_, i) => Boolean(this.findLine(seen, i)));
    for (const i of fresh) {
      this.found[i] = true;
      this.onFound(i);
    }
    return fresh;
  }

  /** Where a line can be read: { side, row, pieceIds }, or null. Boxes that look the same are all fine. */
  findLine(seen, number) {
    const { boxes: wanted } = this.lines[number];
    for (const side of this.isStory ? SIDES : ['F']) {
      const rows = readSide(seen, this.boxes, side);
      const row = rows.findIndex((cells) => cells.every(({ text, isUpright }, i) => (
        text === wanted[i] && (isUpright || !this.isReal))));
      if (row !== -1) return { side, row, pieceIds: rows[row].map(({ pieceId }) => pieceId) };
    }
    return null;
  }

  /**
   * The goal for the hints: see lessons/planner.js. `plan` gives the steps for
   * everything that is still missing, for the cube as she sees it.
   */
  get goal() {
    return {
      hints: 'words',
      isDone: (cube, names) => {
        this.look(cube, names);
        return this.isDone;
      },
      plan: (cube, names) => findWordPlan(this, cube, names),
      copy: () => this.copy().goal,
    };
  }

  copy() {
    return new WordTask({ ...this, found: [...this.found] });
  }

  toSaveData() {
    const { kind, carries, lines, sentence, boxes, isReal, isSecret, found } = this;
    return { kind, carries, lines, sentence, boxes, isReal, isSecret, found: [...found] };
  }

  /** Stops with an error if something does not fit together. */
  static fromSaveData(data) {
    const isText = (value) => typeof value === 'string';
    const size = data?.lines?.[0]?.boxes?.length;
    const isWhole = WORD_SIZES.includes(size) && ['rows', 'story'].includes(data?.kind) && ['letter', 'word'].includes(data.carries)
      && data.boxes?.length === countBoxes(size) && data.boxes.every(isText)
      && data.lines?.length > 0 && data.lines.every((line) => isText(line.text) && isText(line.meaning)
        && line.boxes?.length === size && line.boxes.every(isText))
      && data.sentence?.every((part) => isText(part) || Boolean(data.lines[part]));
    if (!isWhole) throw new Error('These saved words look damaged.');
    return new WordTask(data);
  }
}
