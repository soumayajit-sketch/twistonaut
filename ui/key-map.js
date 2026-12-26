// The keyboard map on the help card. Her own shortcuts come at the end.

import { SIZES_TO_PLAY } from '../builder/cube-list.js';
import { shortcutList } from '../builder/shortcut-list.js';

const KEYS = [
  { keys: ['U', 'D', 'L', 'R', 'F', 'B'], words: 'Turn up, down, left, right, front or back' },
  { keys: ['Shift'], words: 'Hold it with a letter to turn the other way' },
  { keys: ['1', '2', '3', ...(SIZES_TO_PLAY.includes(5) ? ['4'] : [])], words: 'Choose which layers the letters turn (3×3 and bigger)' },
  { keys: ['M', 'E', 'S'], words: 'Turn a middle layer of the 3×3' },
  { keys: ['←', '→', '↑', '↓'], words: 'Turn the whole cube' },
  { keys: ['X', 'Y', 'Z'], words: 'Turn the whole cube like R, U or F' },
  { keys: ['Space'], words: 'Pause' },
  { keys: ['H'], words: 'Hint (2×2 and 3×3)' },
  { keys: ['Ctrl + Z'], words: 'Undo' },
  { keys: ['Ctrl + Y'], words: 'Redo' },
  { keys: ['0'], words: 'Straighten' },
  { keys: ['+', '−'], words: 'Zoom' },
  { keys: ['?'], words: 'Open this help' },
];

export function fillKeyMap(list) {
  const mine = shortcutList.list.map(({ key, name }) => ({ keys: [key.toUpperCase()], words: name }));
  for (const { keys, words } of [...KEYS, ...mine]) {
    const term = document.createElement('dt');
    term.append(...keys.map((key) => {
      const cap = document.createElement('kbd');
      cap.textContent = key;
      return cap;
    }));
    const meaning = document.createElement('dd');
    meaning.textContent = words;
    list.append(term, meaning);
  }
}
