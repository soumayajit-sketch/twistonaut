// Reads the victory tunes from my-stuff/sounds.js.

import { noteToFrequency } from '../audio/notes.js';
import { isText, readList } from './checks.js';
import { missingList, readMine } from './my-files.js';

const FILE = 'my-stuff/sounds.js';
const MOST_NOTES = 40;
const LONGEST_NOTE = 8;
const RESERVE = { name: 'Three steps up', notes: [['C5', 1], ['E5', 1], ['G5', 3]] };

/** Returns { list, problems }, with at least one tune. */
export function readTunes(source) {
  if (!Array.isArray(source)) return { list: [RESERVE], problems: [missingList(FILE, 'victoryTunes')] };
  const { list, problems } = readList(source, { file: FILE, what: 'tune', findProblem: findTuneProblem });
  return { list: list.length > 0 ? list : [RESERVE], problems };
}

function findTuneProblem({ name, notes }) {
  if (!isText(name)) return 'the tune needs a name.';
  if (!Array.isArray(notes) || notes.length === 0) return "the tune needs notes, such as [['C5', 1], ['E5', 2]].";
  if (notes.length > MOST_NOTES) return `this tune has ${notes.length} notes. ${MOST_NOTES} is the most, or the next puzzle has to wait.`;
  const place = notes.findIndex((note) => findNoteProblem(note));
  return place < 0 ? null : `note ${place + 1}: ${findNoteProblem(notes[place])}`;
}

function findNoteProblem(note) {
  if (!Array.isArray(note) || note.length !== 2) return "a note looks like ['C5', 1], with a comma after each one.";
  const [name, length] = note;
  try {
    noteToFrequency(name);
  } catch (problem) {
    return problem.message;
  }
  return length > 0 && length <= LONGEST_NOTE ? null : `the length needs a number from 1 to ${LONGEST_NOTE}, and it says ${JSON.stringify(length)}.`;
}

export const tuneList = readMine('sounds', ({ victoryTunes }) => readTunes(victoryTunes));
