// Short messages at the bottom of the window, and what they say after the start.

import { findProblems } from '../builder/all-problems.js';

const HOW_LONG = 7000; // milliseconds
const findBox = () => document.getElementById('notice');
let timer = null;

export function showNotice(text) {
  findBox().textContent = text;
  findBox().hidden = false;
  clearTimeout(timer);
  timer = setTimeout(hideNotice, HOW_LONG);
}

export function hideNotice() {
  findBox().hidden = true;
}

/** Tells her if something was not as it should be when the game opened. */
export function reportLoading({ damagedSizes, usedBackup }, screen) {
  if (usedBackup) showNotice('Your save looked damaged, so I opened an earlier copy.');
  else if (damagedSizes.length > 0) {
    const names = damagedSizes.map((size) => `${size}×${size}`).join(' and ');
    showNotice(`The saved ${names} cube looked damaged, so I put a new one there.`);
  } else if (screen !== 'lab') reportMyStuff(); // The Lab shows them all.
}

/** Something in the my-stuff folder needs care. The game leaves it out and plays on. */
function reportMyStuff() {
  const problems = findProblems();
  if (problems.length === 0) return;
  console.warn(problems.join('\n')); // All of them, for whoever is changing the files.
  const more = problems.length > 1 ? " There is more in the Builder's Lab." : '';
  showNotice(`Something in my-stuff needs a little care. ${problems[0]}${more}`);
}
