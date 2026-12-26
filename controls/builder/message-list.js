// Reads what Zib says from my-stuff/messages.js.

import { isGroup, isText } from './checks.js';
import { missingList, readMine } from './my-files.js';

const FILE = 'my-stuff/messages.js';
const LONGEST = 120; // More letters do not fit in Zib's bubble.

/** Zib says these if one of the lists has nothing that works. */
const RESERVE = {
  hello: 'Hi! I am Zib. Ready to twist?',
  welcomeBack: 'Your cube waited for you. So did I!',
  solved: 'You did it! My antenna is wiggling!',
  praise: 'Lovely turn!',
  levelDone: 'You make it look easy!',
  practiceDone: 'Good practice! Now you are ready for the real one.',
  zibDidIt: 'That was mostly me turning. Now I want to watch you!',
  daily: 'A tiny puzzle for today. Want a go?',
  dailyDone: 'Small puzzle, big smile!',
  breakTime: 'My battery wants a snack. Shall we stretch and drink some water?',
  testDone: 'You kept your cool. I held my breath!',
  testStopped: 'Every try teaches your hands something.',
  thinking: 'Hmm, let me think...',
  paused: 'Taking a breath. Good idea.',
  lab: 'Welcome to my workshop! Here you change the game.',
};

/** Returns { lists, problems }. Every list has at least one message. */
export function readMessages(source) {
  if (!isGroup(source)) return { lists: Object.fromEntries(Object.entries(RESERVE).map(([name, text]) => [name, [text]])), problems: [missingList(FILE, 'messages')] };
  const problems = Object.keys(source).filter((name) => !RESERVE[name])
    .map((name) => `${FILE}: Zib does not know when to use the list "${name}". The lists are: ${Object.keys(RESERVE).join(', ')}.`);
  const lists = Object.fromEntries(Object.entries(RESERVE).map(([name, reserve]) => {
    const mine = Array.isArray(source[name]) ? source[name] : [];
    if (mine.length === 0) problems.push(`${FILE}: the list "${name}" needs at least one message.`);
    const messages = mine.filter((message, i) => {
      const problem = findMessageProblem(message);
      if (problem) problems.push(`${FILE}, ${name}, message ${i + 1}: ${problem}`);
      return !problem;
    });
    return [name, messages.length > 0 ? messages : [reserve]];
  }));
  return { lists, problems };
}

function findMessageProblem(message) {
  if (!isText(message)) return 'a message needs some text between quote marks.';
  return message.length > LONGEST ? `this one has ${message.length} letters, and Zib's bubble has room for ${LONGEST}.` : null;
}

export const messageList = readMine('messages', ({ messages }) => readMessages(messages));
