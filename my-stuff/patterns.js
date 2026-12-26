// Patterns that you can make on a solved cube. Watch them in the Builder's Lab.
//
//   name   what the pattern is called
//   size   which cube: 2, 3 or 4
//   moves  the turns that make it, starting from a solved cube

export const patterns = [
  { name: 'Six dots', size: 3, moves: "U D' R L' F B' U D'" },
  { name: 'Cube in a cube', size: 3, moves: "F L F U' R U F2 L2 U' L' B D' B' L2 U" },
  { name: 'Tiny checkers', size: 2, moves: 'R2 F2 U2' },
];
