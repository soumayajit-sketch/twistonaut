// Watches what happens around the game: a hidden tab, an open card, a new
// window size, and time going by.

const AUTOSAVE_EVERY = 5000;
const find = (id) => document.getElementById(id);

export function watchThePage(game) {
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => game.applySettings());
  document.addEventListener('visibilitychange', () => {
    game.sounds.setAsleep(document.hidden);
    if (document.hidden) game.challenge.interrupted();
    game.updateClock();
    game.autosave();
  });
  window.addEventListener('blur', () => game.challenge.interrupted());
  window.addEventListener('pagehide', () => game.autosave());
  // Cards pause the clock while they are open.
  for (const card of document.querySelectorAll('dialog')) {
    new MutationObserver(() => game.updateClock()).observe(card, { attributeFilter: ['open'] });
  }
  game.picture.stage.eachFrame.push(() => {
    if (game.screen === 'play' || game.screen === 'review') game.watchActivity();
    if (game.puzzle.clock.isRunning) game.showTime();
  });
  setInterval(() => {
    game.playTime.count(['play', 'review'].includes(game.screen) && !document.hidden);
    if (game.puzzle.clock.isRunning) game.autosave();
    game.breakTime.check();
  }, AUTOSAVE_EVERY);
  for (const kind of ['pointerdown', 'pointermove', 'keydown']) window.addEventListener(kind, () => game.playTime.touch());
  game.screenWatcher = new ResizeObserver(() => game.placeCube());
  game.screenWatcher.observe(find('cube'));
  for (const space of document.querySelectorAll('.cube-space')) game.screenWatcher.observe(space);
}
