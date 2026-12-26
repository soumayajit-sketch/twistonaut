// The tunes that play when a cube is solved. The game picks one of them. Add
// your own at the end of the list, and listen to it in the Builder's Lab!
//
// Each note has a name and a length. C4 is a low C and C5 is a higher one. Add
// # for a sharp, such as F#4. A length of 1 is short and 4 is long.

export const victoryTunes = [
  {
    name: 'Rocket launch',
    notes: [['G4', 1], ['C5', 1], ['E5', 1], ['G5', 2], ['E5', 1], ['G5', 1], ['C6', 4]],
  },
  {
    name: 'Shooting star',
    notes: [['E5', 1], ['G5', 1], ['B5', 1], ['E6', 2], ['D6', 1], ['B5', 1], ['G5', 1], ['E6', 4]],
  },
];
