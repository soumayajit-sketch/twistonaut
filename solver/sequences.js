// The move sequences she learns. Lessons, hints and the step-by-step solvers
// all use these, so they always agree. The first three work on every cube, so
// what she learns in World 1 helps her in World 2 and World 3.

export const SEQUENCES = {
  twist: "R U R' U'",
  sunny: "R U R' U R U2 R'",
  swap: "R' F R' B2 R F' R' B2 R2",
  slideRight: "U R U' R' U' F' U F",
  slideLeft: "U' L' U L U F U' F'",
  sandwich: "F R U R' U' F'",
  carousel: "F2 U L R' F2 L' R U F2",
  // ---- Only on the 4x4 ----
  lift: "Rw U Rw'", // One centre piece goes up from the front to the top.
  bigLift: "Rw U2 Rw'", // Two of them at once.
  handshake: "Uw' R U R' Uw", // Two twins meet, and leave together.
  flipFlop: "Uw' R U R' F R' F' R Uw", // The last twins meet.
  pancake: "2R2 B2 U2 2L U2 2R' U2 2R U2 F2 2R F2 2L' B2 2R2", // Flips the front edge.
  teleport: "2R2 U2 2R2 Uw2 2R2 2U2", // The front and back edges change places.
};
