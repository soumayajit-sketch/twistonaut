// The rules for stars. They never change from game to game, and she can read
// them on the level card.
//
//   1 star   she finished it
//   2 stars  she used no more than one arrow, or let Zib do no more than one turn
//   3 stars  she needed no arrows, and used no more turns than the target
//
// The target is generous: it is not the best possible, only "no big detours".
// If Zib made most of the turns, Zib solved it, so there are no stars.

export function targetFor(planTurns, isShortest) {
  return isShortest ? planTurns * 2 : Math.ceil(planTurns * 1.3) + 4;
}

/** `help` counts how often she used each hint: { question, piece, arrow, move }. */
export function countStars({ turns, target, help, hasWatched = false }) {
  if (help.move > turns / 2) return 0;
  if (hasWatched) return 1;
  const shown = help.arrow + help.move;
  if (shown === 0 && turns <= target) return 3;
  return shown <= 1 ? 2 : 1;
}
