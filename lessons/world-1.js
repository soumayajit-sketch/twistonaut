// World 1: the 2x2, called "Spark".
//
// Each level has a goal, a short lesson, and a way to make puzzles for it.
// Lesson steps can use:
//
//   say     what Zib says. {white} and {yellow} become the theme's colours.
//   start   set the cube up with these moves from solved
//   glow    pieces to light up: the names are in lesson-helpers.js
//   do      moves for her to make, with an arrow
//   watch   a sequence to watch: a name from solver/sequences.js, such as 'twist'
//   task    'turn', 'look' or 'tidy': something to try in her own way

import {
  fittingWhiteCorners, hasWhiteLayer, hasYellowTop, solveByMethod,
} from '../solver/method-2x2.js';
import { partlySolved, turnsAway } from './make-puzzle.js';

const isSolved = (cube) => cube.isSolved();
const hasWhiteCorners = (count) => (cube) => fittingWhiteCorners(cube).length >= count;
const byMethod = (isDone) => (cube, limit) => solveByMethod(cube, isDone, limit);

// The solved cube with {white} at the bottom, then a sequence backwards, so
// that doing the sequence finishes the job.
const ONE_TWIST_LEFT = "z2 U R U' R'";
const TWO_WHITE_LEFT = "z2 U R U' R' y U R U' R'";
const ONE_SUNNY_LEFT = "z2 R U2 R' U' R U' R'";
const ONE_SWAP_LEFT = "z2 R2 B2 R F R' B2 R F' R";

export const world1 = {
  name: 'Spark',
  size: 2,
  levels: [
    {
      id: 'spark-1',
      title: 'Hello, cube!',
      goal: 'Turn it and look around',
      lesson: [
        { say: 'Drag a sticker, and its layer turns. Try it!', task: 'turn' },
        { say: 'Drag the sky to look around. Can you find the {yellow} side?', task: 'look' },
        { say: 'Undo takes back a turn. Press it until the cube is neat again.', task: 'tidy' },
        { say: 'This cube has 8 pieces. Each one is a corner with three colours.', glow: 'corner' },
        { say: 'Stickers never move by themselves. The whole piece moves. That is the big secret of every cube!' },
      ],
    },
    {
      id: 'spark-2',
      title: 'One little turn',
      goal: 'Solve it with one turn',
      hints: 'shortest',
      isDone: isSolved,
      makePuzzle: turnsAway(1),
      lesson: [
        { say: 'Turns have names. R is the Right side, turned like a clock. Do R!', start: '', do: 'R' },
        { say: "R' goes the other way. The little mark means \"backwards\".", do: "R'" },
        { say: 'U is the side on top. U stands for Up.', do: 'U' },
        { say: "Can you guess how to take it back? It is U'.", do: "U'" },
      ],
    },
    {
      id: 'spark-3',
      title: 'Two turns',
      goal: 'Solve it with two turns',
      hints: 'shortest',
      isDone: isSolved,
      makePuzzle: turnsAway(2),
      lesson: [
        { say: 'F is the side that faces you. F stands for Front.', start: '', do: 'F' },
        { say: "And F' takes it back.", do: "F'" },
        { say: 'A 2 means turn it twice. Do U2.', do: 'U2' },
        { say: 'Here somebody did R and then U. Take back the last one first, like taking off your shoes before your socks!', start: 'R U', do: "U'" },
        { say: "Now take back the R.", do: "R'" },
      ],
    },
    {
      id: 'spark-4',
      title: 'Three turns',
      goal: 'Solve it with three turns',
      hints: 'shortest',
      isDone: isSolved,
      makePuzzle: turnsAway(3),
      lesson: [
        { say: 'Look at the glowing corners. Their colours match on every side, so they belong together.', start: "F R U'", glow: 'pair' },
        { say: 'Find a pair first. Then ask: which layer does not agree? Try this turn and see more pairs appear.', do: 'U' },
        { say: 'More corners agree now. Next one!', do: "R'" },
        { say: 'And the last one.', do: "F'" },
      ],
    },
    {
      id: 'spark-5',
      title: 'One corner home',
      goal: 'Put the last {white} corner in the bottom layer',
      hints: 'method',
      steps: byMethod(hasWhiteLayer),
      isDone: hasWhiteLayer,
      makePuzzle: partlySolved({ isReady: hasWhiteCorners(3), isDone: hasWhiteLayer }),
      lesson: [
        { say: 'Now we build the cube in layers. {White} goes at the bottom. Three {white} corners are home already.', start: ONE_TWIST_LEFT, glow: 'white' },
        { say: 'This one is missing. It waits above its gap. Look: its colours match both sides of the gap.', glow: 'missing' },
        { say: "This is Zib's twist: R U R' U'. Press Play and watch how the gap comes up to fetch the corner.", watch: 'twist' },
        { say: "Your turn! Do Zib's twist.", start: ONE_TWIST_LEFT, do: 'twist' },
        { say: 'Each twist also turns the corner a little. If {white} is not at the bottom yet, just do the twist again.' },
      ],
    },
    {
      id: 'spark-6',
      title: 'Two corners home',
      goal: 'Put two {white} corners in the bottom layer',
      hints: 'method',
      steps: byMethod(hasWhiteLayer),
      isDone: hasWhiteLayer,
      makePuzzle: partlySolved({ isReady: hasWhiteCorners(2), isDone: hasWhiteLayer }),
      lesson: [
        { say: 'Two corners are missing now. Do them one at a time.', start: TWO_WHITE_LEFT, glow: 'missing' },
        { say: "First, Zib's twist for the front right gap.", do: 'twist' },
        { say: "The next gap is not at the front right. Turn the whole cube to bring it there. That is y', and it mixes nothing.", do: "y'" },
        { say: 'The corner waits above its gap again. You know what to do!', do: 'twist' },
        { say: "If a {white} corner is stuck in the bottom layer, one Zib's twist lifts it out." },
      ],
    },
    {
      id: 'spark-7',
      title: 'The {white} layer',
      goal: 'Finish the whole {white} layer',
      hints: 'method',
      steps: byMethod(hasWhiteLayer),
      isDone: hasWhiteLayer,
      makePuzzle: partlySolved({ isReady: hasWhiteCorners(1), isDone: hasWhiteLayer }),
      lesson: [
        { say: 'Where do we begin on a mixed cube? With any {white} corner! Hold it so {white} is at the bottom.', start: "z2 U R U' R' y U R U' R' y U R U' R'" },
        { say: 'Then bring in the other three. Look for a {white} corner in the top layer, put it above its gap, and twist.', glow: 'missing' },
        { say: 'The sides must match too. If {white} is at the bottom but the side colours do not agree, that corner is in the home of another one.' },
      ],
    },
    {
      id: 'spark-8',
      title: 'Sunny side up',
      goal: 'Turn the whole top {yellow}',
      hints: 'method',
      steps: byMethod(hasYellowTop),
      isDone: hasYellowTop,
      makePuzzle: partlySolved({ isReady: hasWhiteLayer, isDone: hasYellowTop }),
      lesson: [
        { say: 'The {white} layer is done. Now we want {yellow} on top, without losing our work.', start: ONE_SUNNY_LEFT, glow: 'yellow' },
        { say: "Count the {yellow} stickers on top. There is one, so it goes to the front left. It is there already!" },
        { say: 'This is the sunny sequence. Watch the {white} layer: it breaks, and then it comes back.', watch: 'sunny' },
        { say: 'Now you. Do not stop in the middle, even if it looks messy!', start: ONE_SUNNY_LEFT, do: 'sunny' },
        { say: 'If none is on top, find a {yellow} that looks left. If two are on top, find one that looks at you. Put that corner at the front left, and go!' },
      ],
    },
    {
      id: 'spark-9',
      title: 'The last corners',
      goal: 'Move the last corners home',
      hints: 'method',
      steps: byMethod(isSolved),
      isDone: isSolved,
      makePuzzle: partlySolved({
        isReady: hasYellowTop,
        isDone: isSolved,
        // Only lining up the top would be too easy, so that does not count as a puzzle.
        isTooEasy: (cube) => solveByMethod(cube).every((step) => step.kind === 'finish'),
      }),
      lesson: [
        { say: '{Yellow} is on top, but some corners are sitting in each other\'s chairs.', start: ONE_SWAP_LEFT },
        { say: 'Look for two matching stickers side by side. We call them headlights. Put them at the back.', glow: 'headlights' },
        { say: 'This is the swap sequence. It is long, so take your time.', watch: 'swap' },
        { say: 'Now you. The arrow will help you.', start: ONE_SWAP_LEFT, do: 'swap' },
        { say: 'No headlights anywhere? Then do the swap from any side, and look again.' },
      ],
    },
    {
      id: 'spark-10',
      title: 'Boss: the big mix',
      goal: 'Solve a fully mixed cube',
      hints: 'method',
      steps: byMethod(isSolved),
      isDone: isSolved,
      isBoss: true,
      makePuzzle: (difficulty, random) => (difficulty === 'easy'
        ? partlySolved({ isReady: hasWhiteLayer, isDone: isSolved })('normal', random)
        : partlySolved({ isReady: () => true, isDone: isSolved })('normal', random)),
      lesson: [
        { say: 'You know everything you need! First the {white} layer, with Zib\'s twist.' },
        { say: 'Then {yellow} to the top, with the sunny sequence.' },
        { say: 'Last, the corners, with the headlights and the swap. Hints are here if you want them. Ready?' },
      ],
    },
  ],
};
