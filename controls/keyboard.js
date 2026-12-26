// Turns key presses into commands. `keyToCommand` has no screen code in it, so
// it can be tested. Her own shortcuts come from my-stuff/shortcuts.js.

const FACE_KEYS = ['u', 'd', 'l', 'r', 'f', 'b'];
const MIDDLE_KEYS = ['m', 'e', 's'];
const WHOLE_CUBE_KEYS = ['x', 'y', 'z'];

// The way the front of the cube moves. y turns the front to the left.
const ARROW_KEYS = { arrowleft: 'y', arrowright: "y'", arrowup: 'x', arrowdown: "x'" };

const OTHER_KEYS = {
  1: { do: 'chooseLayers', number: 0 },
  2: { do: 'chooseLayers', number: 1 },
  3: { do: 'chooseLayers', number: 2 },
  4: { do: 'chooseLayers', number: 3 }, // Only the 5x5 has a fourth choice.
  0: { do: 'straighten' },
  '+': { do: 'zoom', amount: 1.12 },
  '=': { do: 'zoom', amount: 1.12 },
  '-': { do: 'zoom', amount: 1 / 1.12 },
  '?': { do: 'help' },
  h: { do: 'hint' },
  ' ': { do: 'pause' },
};

/** Does the game itself use this key? Then it is not free for a shortcut of her own. */
export const isGameKey = (key) => keyToCommand({ key }) !== null;

/**
 * Returns a command such as { do: 'turnFace', face: 'R', reverse: true }, or null.
 * `mine` are her own shortcuts: { key, moves } or { key, button }.
 */
export function keyToCommand({ key, shiftKey = false, ctrlKey, metaKey, altKey, repeat }, mine = []) {
  const name = key.toLowerCase();
  if (altKey) return null;
  if (ctrlKey || metaKey) {
    if (name === 'z') return { do: shiftKey ? 'redo' : 'undo' };
    if (name === 'y') return { do: 'redo' };
    return null; // Leave the browser's own shortcuts alone.
  }
  if (OTHER_KEYS[name]) return repeat && name !== '+' && name !== '-' ? null : OTHER_KEYS[name];
  if (repeat) return null; // Holding a key down must not spin the cube forever.
  if (FACE_KEYS.includes(name)) return { do: 'turnFace', face: name.toUpperCase(), reverse: shiftKey };
  if (MIDDLE_KEYS.includes(name)) return { do: 'turnMiddle', name: name.toUpperCase() + prime(shiftKey) };
  if (WHOLE_CUBE_KEYS.includes(name)) return { do: 'turnCube', name: name + prime(shiftKey) };
  if (ARROW_KEYS[name]) return { do: 'turnCube', name: ARROW_KEYS[name] };
  const shortcut = mine.find((each) => each.key === name);
  return shortcut ? { do: 'shortcut', shortcut, reverse: shiftKey } : null;
}

function prime(isReverse) {
  return isReverse ? "'" : '';
}

/** `isPlaying` says whether the keys should turn the cube right now. */
export function listenToKeyboard(run, isPlaying, mine) {
  window.addEventListener('keydown', (event) => {
    if (!isPlaying() || document.querySelector('dialog[open]')) return;
    // A slider uses the arrow keys itself.
    if (event.target.matches?.('input') && event.key.startsWith('Arrow')) return;
    // Someone using only the keyboard presses a chosen button with Space.
    if (event.key === ' ' && event.target.matches?.('button')) return;
    const command = keyToCommand(event, mine);
    if (!command) return;
    event.preventDefault();
    run(command);
  });
}
