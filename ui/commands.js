// What each command from the keyboard does. The keys are in controls/keyboard.js.

/** Runs a command from the keyboard. */
export function obey(game, command) {
  if (game.isShow && command.do === 'pause') { game.activity.togglePlay(); return; }
  if (game.isShow && ['undo', 'redo'].includes(command.do)) return;
  const { stage, spin } = game.picture;
  const { panel } = game.playScreen;
  const actions = {
    turnFace: ({ face, reverse }) => game.turnSeen(panel.choice.nameFor(face) + (reverse ? "'" : '')),
    turnMiddle: ({ name }) => game.turnMiddle(name),
    turnCube: ({ name }) => game.turnSeen(name),
    chooseLayers: ({ number }) => panel.chooseLayers(number),
    undo: () => game.player.undo(),
    redo: () => game.player.redo(),
    straighten: () => spin.straighten(),
    zoom: ({ amount }) => stage.setZoom(stage.zoom * amount),
    help: () => game.help(),
    hint: () => game.levels.hint(),
    pause: () => game.pause(),
    shortcut: ({ shortcut, reverse }) => game.lab.runShortcut(shortcut, reverse),
  };
  actions[command.do](command);
}
