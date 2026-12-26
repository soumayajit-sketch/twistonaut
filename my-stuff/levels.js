// Your own levels! You play them in the Builder's Lab. There are two kinds.
//
// A cube to solve:
//
//   name   what the level is called. Every level needs a different name
//   size   which cube: 2, 3 or 4
//   moves  how the cube gets mixed. To solve it, you do them backwards
//   goal   what to do. You can leave it out
//
// A sentence to build on the Word Cube:
//
//   name      what the level is called
//   sentence  3 words for the 3x3, or 4 words for the 4x4. A word has 7 letters
//             at most on the 3x3, and 6 on the 4x4
//   meaning   the first hint that Zib gives. Do not say the words themselves!
//
// Try your moves in the Builder's Lab before you write them here.

export const levels = [
  { name: 'Three little turns', size: 2, moves: "R U F'" },
  { name: 'Wobbly tower', size: 3, moves: "F R U'", goal: 'Make the tower stand up again' },
  { name: 'Post from Zib', sentence: 'Robots love cubes.', meaning: 'It tells what machines like to play with.' },
];
