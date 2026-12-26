// World 2: the 3x3, called "Explorer".
//
// The levels follow the stages of solver/method-3x3.js, one new idea at a
// time. The comment at the top of world-1.js explains how lessons are written.
// `stage` is the part of a solve that the level practises.

import { solveByMethod, solveDaisy, hasCross, hasFirstLayer, hasFullDaisy, hasLastCorners, hasTwoLayers, hasYellowCross, hasYellowFace }
  from '../solver/method-3x3.js';
import { partlySolved } from './make-puzzle.js';

const isSolved = (cube) => cube.isSolved();
const byMethod = (isDone) => (cube, limit) => solveByMethod(cube, isDone, limit);

/** A mixed cube that is solved up to `isReady`. The level is to go on until `isDone`. */
const from = (isReady, isDone, more = {}) => partlySolved({ size: 3, isReady, isDone, ...more });

// Solved with {yellow} on top, and then some turns backwards.
const DAISY = 'z2 F2 R2 B2 L2';
const ONE_TWIST_LEFT = "z2 U R U' R'";
const TWO_TWISTS_LEFT = "z2 U R U' R' y U R U' R'";
const SLIDE_RIGHT_LEFT = "z2 F' U' F U R U R' U'";
const SLIDE_LEFT_LEFT = "z2 F U F' U' L' U' L U";
const SANDWICH_LEFT = "z2 F U R U' R' F'";
const TWO_SANDWICHES_LEFT = "z2 F U R U' R' F' F U R U' R' F'";
const SUNNY_LEFT = "z2 R U2 R' U' R U' R'";
const SWAP_LEFT = "z2 R2 B2 R F R' B2 R F' R";
const CAROUSEL_LEFT = "z2 F2 U' R' L F2 R L' U' F2";

export const world2 = {
  name: 'Explorer',
  size: 3,
  levels: [
    {
      id: 'explorer-1',
      title: 'Meet the pieces',
      goal: 'Find centres, edges and corners',
      lesson: [
        { say: 'A bigger cube! Turn some layers and see what moves.', task: 'turn' },
        { say: 'Press Undo until it is neat again.', task: 'tidy' },
        { say: 'These are the centres. Each has one colour, and it is the boss of its side: the {green} centre says "this side will be {green}".', start: '', glow: 'centres' },
        { say: 'Do R, and watch the {red} centre. It spins, but it never leaves its place!', do: 'R' },
        { say: 'These are edges. They have two colours, and there are 12 of them.', start: '', glow: 'edges' },
        { say: 'And these are corners, with three colours. There are 8, just like on your small cube.', glow: 'corners' },
        { say: 'L is the Left side, turned like a clock when you look at it from the left. Do L!', do: 'L' },
        { say: 'An edge can never become a corner. So we always ask two questions: which piece is it, and where is its home?' },
      ],
    },
    {
      id: 'explorer-2',
      title: 'The daisy',
      goal: 'Put four {white} petals around the {yellow} centre',
      hints: 'method',
      stage: 'petals',
      steps: solveDaisy,
      isDone: hasFullDaisy,
      makePuzzle: from(() => true, hasFullDaisy, { solve: (cube, isDone, limit) => solveDaisy(cube, limit) }),
      lesson: [
        { say: 'This is a daisy: a {yellow} centre with four {white} petals. The petals are the {white} edges.', start: DAISY, glow: 'petals' },
        { say: 'This petal slipped into the middle layer. One turn of the right side lifts it up. Do R!', start: `${DAISY} R'`, glow: 'loosePetal', do: 'R' },
        { say: 'This one is at the bottom, and {white} looks down. Turn its side twice.', start: 'z2 F2 B2 L2', glow: 'loosePetal', do: 'R2' },
        { say: 'Careful, a petal sits where the new one wants to go! First turn the top to make room, then lift.', start: `${DAISY} R' U`, glow: 'loosePetal', do: "U' R" },
        { say: 'Does {white} look sideways at the top or the bottom? Turn that side once. Then the edge is in the middle layer, and you know what to do.' },
      ],
    },
    {
      id: 'explorer-3',
      title: 'The {white} cross',
      goal: 'Bring the four petals down to {white}',
      hints: 'method',
      stage: 'cross',
      steps: byMethod(hasCross),
      isDone: hasCross,
      makePuzzle: from(hasFullDaisy, hasCross, { prepare: solveDaisy }),
      lesson: [
        { say: 'Every petal has a second colour, on its side. It wants to go to the centre with that colour.', start: `${DAISY} U`, glow: 'petals' },
        { say: 'Turn the top until the front petal matches the front centre.', do: "U'" },
        { say: 'It matches! Turn that side twice, and the petal goes down to {white}.', do: 'F2' },
        { say: 'The right petal matches its centre too. Bring it down.', do: 'R2' },
        { say: 'Now the last two: the left side, and then the back.', do: 'L2 B2' },
        { say: 'That is the {white} cross! On a mixed cube, you turn the top again before each petal.', glow: 'cross' },
      ],
    },
    {
      id: 'explorer-4',
      title: 'The {white} corners',
      goal: 'Finish the whole {white} layer',
      hints: 'method',
      stage: 'corners',
      steps: byMethod(hasFirstLayer),
      isDone: hasFirstLayer,
      makePuzzle: from(hasCross, hasFirstLayer),
      lesson: [
        { say: 'You know this one! A {white} corner waits above its gap at the front right. Its colours match the centres on both sides.', start: ONE_TWIST_LEFT, glow: 'missing' },
        { say: "Zib's twist works here too. Do it!", do: 'twist' },
        { say: 'If {white} is not at the bottom yet, do the twist again. Sometimes it takes three or even five.' },
        { say: 'Here two corners are missing. First the one at the front right.', start: TWO_TWISTS_LEFT, do: 'twist' },
        { say: "Then turn the whole cube, y', to bring the next gap to the front right.", do: "y'" },
        { say: 'And twist it in.', do: 'twist' },
        { say: "Is a {white} corner stuck in the bottom layer? One Zib's twist lifts it out." },
      ],
    },
    {
      id: 'explorer-5',
      title: 'The middle layer',
      goal: 'Slide four edges into the middle layer',
      hints: 'method',
      stage: 'middle',
      steps: byMethod(hasTwoLayers),
      isDone: hasTwoLayers,
      makePuzzle: from(hasFirstLayer, hasTwoLayers),
      lesson: [
        { say: 'The middle layer needs only four edges. Look on top for an edge without {yellow}.', start: SLIDE_RIGHT_LEFT, glow: 'slider' },
        { say: 'Its front colour matches the front centre. The colour on top tells you where it goes. Here that is to the right.', glow: 'slider' },
        { say: 'This is the right slide. Watch how the edge finds its corner, and they go home together.', watch: 'slideRight' },
        { say: 'Your turn!', start: SLIDE_RIGHT_LEFT, do: 'slideRight' },
        { say: 'This edge goes to the left. The left slide is the same dance in a mirror.', start: SLIDE_LEFT_LEFT, do: 'slideLeft' },
        { say: 'If every edge on top has {yellow}, one of yours is stuck in the middle layer. Slide any edge into its place, and it pops out.' },
      ],
    },
    {
      id: 'explorer-6',
      title: 'The {yellow} cross',
      goal: 'Make a {yellow} cross on top',
      hints: 'method',
      stage: 'yellowCross',
      steps: byMethod(hasYellowCross),
      isDone: hasYellowCross,
      makePuzzle: from(hasTwoLayers, hasYellowCross),
      lesson: [
        { say: 'Two layers are done! Look only at the {yellow} edges on top. Here they make a line with the centre.', start: SANDWICH_LEFT, glow: 'yellowEdges' },
        { say: "This is the sandwich. The front is the bread, and Zib's twist is the filling.", watch: 'sandwich' },
        { say: 'A line must lie from left to right. It does, so make a sandwich!', start: SANDWICH_LEFT, do: 'sandwich' },
        { say: 'Here they make a hook. Hold it at the back left. One sandwich turns a hook into a line.', start: TWO_SANDWICHES_LEFT, glow: 'yellowEdges' },
        { say: 'Do the first one.', do: 'sandwich' },
        { say: 'A line! One more sandwich.', do: 'sandwich' },
        { say: 'Only the centre is {yellow}? Then make a sandwich from any side, and a hook appears.' },
      ],
    },
    {
      id: 'explorer-7',
      title: 'The {yellow} face',
      goal: 'Turn the whole top {yellow}',
      hints: 'method',
      stage: 'yellowFace',
      steps: byMethod(hasYellowFace),
      isDone: hasYellowFace,
      makePuzzle: from(hasYellowCross, hasYellowFace),
      lesson: [
        { say: 'Now the corners turn {yellow}. You learned this on your small cube!', start: SUNNY_LEFT, glow: 'yellow' },
        { say: 'One corner is {yellow} on top, so it sits at the front left. Do the sunny sequence.', do: 'sunny' },
        { say: 'If no corner is ready, find a {yellow} that looks left. If two are ready, find one that looks at you. Put that corner at the front left.' },
        { say: 'Sometimes you need the sunny sequence two or three times. Look at the top again each time.' },
      ],
    },
    {
      id: 'explorer-8',
      title: 'The last corners',
      goal: 'Move the last corners home',
      hints: 'method',
      stage: 'lastCorners',
      steps: byMethod(hasLastCorners),
      isDone: hasLastCorners,
      makePuzzle: from(hasYellowFace, hasLastCorners, {
        // Only lining up the top would be too easy, so that does not count as a puzzle.
        isTooEasy: (cube) => solveByMethod(cube, hasLastCorners).every((step) => step.kind === 'lineUp'),
      }),
      lesson: [
        { say: 'Look at the sides of the top layer. One side has two corners with the same colour: headlights! Never mind the edge between them.', start: SWAP_LEFT, glow: 'headlights' },
        { say: 'The headlights are at the back. Now do the swap sequence from World 1.', do: 'swap' },
        { say: 'When every side has headlights, turn the top until the corners match the centres below them.' },
      ],
    },
    {
      id: 'explorer-9',
      title: 'The last edges',
      goal: 'Move the last edges home',
      hints: 'method',
      stage: 'lastEdges',
      steps: byMethod(isSolved),
      isDone: isSolved,
      makePuzzle: from(hasLastCorners, isSolved),
      lesson: [
        { say: 'So close! This edge is home already. We hold it at the back.', start: CAROUSEL_LEFT, glow: 'homeEdge' },
        { say: 'The other three must change chairs. This is the carousel.', watch: 'carousel' },
        { say: 'Now you take them for a ride!', start: CAROUSEL_LEFT, do: 'carousel' },
        { say: 'Sometimes the three edges need a second ride. If no edge is home, do the carousel from any side, and one will be.' },
      ],
    },
    {
      id: 'explorer-10',
      title: 'Boss: the whole cube',
      goal: 'Solve a fully mixed cube',
      hints: 'method',
      stage: 'lastEdges',
      steps: byMethod(isSolved),
      isDone: isSolved,
      isBoss: true,
      makePuzzle: (difficulty, random) => from(difficulty === 'easy' ? hasFirstLayer : () => true, isSolved)('normal', random),
      lesson: [
        { say: 'You know all the steps now. First the daisy, the {white} cross, and the {white} corners.' },
        { say: 'Then the middle layer, with the right slide and the left slide.' },
        { say: 'Then the top: sandwich, sunny, swap, carousel.' },
        { say: 'It is a long trip, and your cube is saved all the time. Take a break when you like. Ready?' },
      ],
    },
  ],
};
