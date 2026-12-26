// Remembers everything she does in one puzzle, in order: every turn, also the
// ones she took back, every hint, every word she found, and how she was looking.
//
// An event is { at, kind, move, names, help, line }:
//
//   at      the time on the puzzle's clock, in milliseconds
//   kind    'turn', 'zib' (Zib made the turn for her), 'undo', 'redo', 'help' or 'found'
//   move    the engine's move, for 'turn' and 'zib'
//   names   how she was looking at the cube (see controls/view-names.js)
//   help    'question', 'piece', 'arrow' or 'watch'
//   line    on the Word Cube: the number of the word or sentence she found

import { namesFrom } from '../controls/view-names.js';
import { isWholeCubeTurn } from '../engine/move.js';
import { moveToText, parseMove } from '../engine/notation.js';

const TURNS = ['turn', 'zib'];
const HELP = ['question', 'piece', 'arrow', 'watch'];
export const START_VIEW = namesFrom('U', 'F');

export class Recording {
  constructor(size) {
    this.size = size;
    this.events = [];
    this.hasTimes = true; // False if the first turns come from an old save without times.
  }

  /** `kind` is 'turn', 'undo' or 'redo'. `by` is 'zib' if Zib made the turn. */
  addTurn({ kind, move, by, names, at }) {
    const event = { at: Math.round(at), kind: kind === 'turn' && by === 'zib' ? 'zib' : kind, names };
    if (kind === 'turn') event.move = move;
    this.events.push(event);
  }

  addHelp(help, at) {
    this.events.push({ at: Math.round(at), kind: 'help', help, names: this.events.at(-1)?.names ?? START_VIEW });
  }

  addFound(line, names, at) {
    this.events.push({ at: Math.round(at), kind: 'found', line, names });
  }

  /** The turns that count: without the ones she took back. Each one knows its event. */
  get path() {
    const done = [];
    const undone = [];
    this.events.forEach(({ at, kind, move, names }, event) => {
      if (TURNS.includes(kind)) {
        done.push({ at, move, names, event, by: kind === 'zib' ? 'zib' : 'her' });
        undone.length = 0;
      }
      if (kind === 'undo' && done.length > 0) undone.push(done.pop());
      if (kind === 'redo' && undone.length > 0) done.push({ ...undone.pop(), at, names, event });
    });
    return done;
  }

  get takenBack() {
    return this.events.filter(({ kind }) => kind === 'undo').length;
  }

  /** How often she used each kind of help. */
  countHelp() {
    const count = (test) => this.events.filter(test).length;
    const help = Object.fromEntries(HELP.map((name) => [name, count((event) => event.help === name)]));
    help.move = count((event) => event.kind === 'zib' && !isWholeCubeTurn(event.move, this.size));
    return help;
  }

  // Saved as short lists such as [850, "turn", "U'"]. A "view" line is added
  // whenever she looks at the cube from another side.
  toSaveData() {
    const lines = [];
    let view = 'UF';
    for (const { at, kind, move, names, help, line } of this.events) {
      const now = names.U + names.F;
      if (now !== view) lines.push([at, 'view', now]);
      view = now;
      if (move) lines.push([at, kind, moveToText(move, this.size)]);
      else lines.push([at, kind, ...[help, line].filter((value) => value !== undefined)]);
    }
    return { hasTimes: this.hasTimes, events: lines };
  }

  static fromSaveData(data, size) {
    const recording = new Recording(size);
    recording.hasTimes = data.hasTimes !== false;
    let names = START_VIEW;
    for (const [at, kind, text] of data.events) {
      if (!Number.isFinite(at)) throw new Error('This recording has a damaged time.');
      if (kind === 'view') names = namesFrom(text[0], text[1]);
      else if (TURNS.includes(kind)) recording.events.push({ at, kind, names, move: parseMove(text, size) });
      else if (kind === 'undo' || kind === 'redo') recording.events.push({ at, kind, names });
      else if (kind === 'help' && HELP.includes(text)) recording.events.push({ at, kind, names, help: text });
      else if (kind === 'found' && Number.isInteger(text)) recording.events.push({ at, kind, names, line: text });
      else throw new Error('This recording has a line I cannot read.');
    }
    return recording;
  }

  /** For a cube that was saved before recordings existed. We know the turns, but not when she made them. */
  static fromTurns(moves, size) {
    const recording = new Recording(size);
    for (const move of moves) recording.addTurn({ kind: 'turn', move, names: START_VIEW, at: 0 });
    recording.hasTimes = moves.length === 0;
    return recording;
  }
}
