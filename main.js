// Builds the game from its parts and starts it.

import { Game } from './ui/game.js';

try {
  // You can type "twistonaut" in the browser's console to explore the game.
  window.twistonaut = new Game();
} catch (problem) {
  console.error(problem);
  document.getElementById('notice').hidden = false;
  document.getElementById('notice').textContent =
    'The 3D cube could not start. Try updating your browser, or another one.';
}
