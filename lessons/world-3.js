// World 3: the 4x4, called "Master".
//
// The levels follow the stages of solver/method-4x4.js. The comment at the top
// of world-1.js explains how lessons are written.

import { TO_BOTTOM, WHITE, addStep, pointsTo } from '../solver/method-tools.js';
import { countPairs } from '../solver/edges-4x4.js';
import {
  hasCentres, hasFirstLayer, hasLastCorners, hasTwins, hasTwoLayers, hasWhiteCentre, hasYellowCentre, hasYellowCross,
  isReduced, solveByMethod,
} from '../solver/method-4x4.js';
import { SEQUENCES } from '../solver/sequences.js';
import { mixedLikeSmall, partlySolved } from './make-puzzle.js';

const isSolved = (cube) => cube.isSolved();
const byMethod = (isDone) => (cube, limit) => solveByMethod(cube, isDone, limit);

/** A mixed cube that is solved up to `isReady`. The level is to go on until `isDone`. */
const from = (isReady, isDone, more = {}) => partlySolved({ size: 4, isReady, isDone, ...more });

/** All the centres are whole, and {white} goes to the bottom, as in the lessons. */
function standing(isReady) {
  return (cube) => {
    const steps = solveByMethod(cube, isReady);
    const work = { cube: cube.clone().turnAll(steps.flatMap(({ moves }) => moves)), steps, turns: 0 };
    const white = work.cube.pieces.find(({ stickers }) => String(stickers) === WHITE);
    addStep(work, 'holdCentre', 'daisy', TO_BOTTOM[pointsTo(white, WHITE)], [white]);
    return steps;
  };
}

/** The centres and edges are done already. `oddCase` is a sequence that makes a cube no 3x3 can show. */
const fromSmall = (isReady, isDone, oddCase = '', more = {}) => from(isReady, isDone, {
  scramble: mixedLikeSmall(oddCase), prepare: standing(isReady), ...more,
});

const hasPairsFrom = (count) => (cube) => hasCentres(cube) && countPairs(cube) >= count;

// Solved with {yellow} on top, or lying on its side, and then a sequence backwards.
const PIECE_DOWN = "Rw U' Rw'";
const TWO_DOWN = "Rw U2 Rw'";
const TWINS_APART = "z2 Uw' R U' R' Uw";
const LAST_TWINS_APART = "z2 Uw' R' F R F' R U' R' Uw";
const ONE_TWIST_LEFT = "z2 U R U' R'";
const SLIDE_RIGHT_LEFT = "z2 F' U' F U R U R' U'";
const PANCAKE_LEFT = "z2 2R2 B2 2L F2 2R' F2 U2 2R' U2 2R U2 2L' U2 B2 2R2";
const TELEPORT_LEFT = "z2 2U2 2R2 Uw2 2R2 U2 2R2";

export const world3 = {
  name: 'Master',
  size: 4,
  levels: [
    {
      id: 'master-1',
      title: 'Meet the Master',
      goal: 'Turn the inner layers, and see the centres move',
      lesson: [
        { say: 'The biggest cube! It has four layers in each direction. Drag any sticker, and that layer turns.', task: 'turn' },
        { say: 'Press Undo until it is neat again.', task: 'tidy' },
        { say: 'On your 3×3, a centre was one piece, and it never left its place. Here every centre is four small pieces.', start: '', glow: 'centres' },
        { say: 'Do 2R. That is only the second layer from the right.', do: '2R' },
        { say: 'Look at the front: the centre came apart! Inner layers can move centre pieces, so here we have to build the centres first.', glow: 'centres' },
        { say: "Take it back with 2R'.", do: "2R'" },
        { say: 'This is a wide turn: the two layers on the right go together. While the arrow shows it, drag one of them and both will turn. You can also press "Wide" above the move buttons.', start: '', do: 'Rw' },
        { say: "And back again: Rw'.", do: "Rw'" },
        { say: 'Edges are different too. Every edge is made of two pieces with the same two colours. We call them twins.', start: '', glow: 'frontEdge' },
        { say: 'So here is the plan. First build the centres. Then bring the twins together. And then... it turns just like a 3×3!' },
      ],
    },
    {
      id: 'master-2',
      title: 'The {white} centre',
      goal: 'Bring four {white} centre pieces together',
      hints: 'method',
      stage: 'whiteCentre',
      steps: byMethod(hasWhiteCentre),
      isDone: hasWhiteCentre,
      makePuzzle: from(() => true, hasWhiteCentre),
      lesson: [
        { say: 'Four {white} pieces make the {white} centre. They all look the same, so any of them can go anywhere in it.', start: '', glow: 'whiteCentre' },
        { say: 'One {white} piece has slipped to the front. It waits at the bottom right of the front centre, and that is where the lift starts.', start: PIECE_DOWN, glow: 'passenger' },
        { say: 'Watch the lift: up, turn, down.', watch: 'lift' },
        { say: 'Your turn! The lift is all you need for every centre.', start: PIECE_DOWN, do: 'lift' },
        { say: 'Two pieces, one above the other? Then the top turns twice: the big lift.', start: TWO_DOWN, do: 'bigLift' },
        { say: 'This piece is not at the bottom right yet. Turn the front to bring it there.', start: `${PIECE_DOWN} F'`, glow: 'passenger', do: 'F' },
        { say: 'Now it can take the lift.', do: 'lift' },
        { say: "The piece needs room at the back left of the top. Here {white} is in that place. Do U' to make room.", start: `${PIECE_DOWN} U`, do: "U'" },
        { say: 'And up it goes!', do: 'lift' },
      ],
    },
    {
      id: 'master-3',
      title: 'The {yellow} centre',
      goal: 'Build the {yellow} centre across from {white}',
      hints: 'method',
      stage: 'yellowCentre',
      steps: byMethod(hasYellowCentre),
      isDone: hasYellowCentre,
      makePuzzle: from(hasWhiteCentre, hasYellowCentre),
      lesson: [
        { say: '{Yellow} always lives across from {white}. So hold {white} at the bottom, and build {yellow} on top.', start: 'z2', glow: 'whiteCentre' },
        { say: 'The lift changes only the front and the top. {White} is at the bottom, so it is safe!', start: `z2 ${PIECE_DOWN}`, glow: 'passenger' },
        { say: 'Try it. While the layers are up, {white} comes apart. After the last turn it is whole again.', do: 'lift' },
        { say: 'A {yellow} piece on another side? Turn the whole cube with y to bring it to the front.', start: `z2 ${PIECE_DOWN} y'`, glow: 'passenger', do: 'y' },
        { say: 'There it is, at the bottom right. Do the lift!', do: 'lift' },
      ],
    },
    {
      id: 'master-4',
      title: 'Four neighbours',
      goal: 'Build the last four centres in the right order',
      hints: 'method',
      stage: 'centres',
      steps: byMethod(hasCentres),
      isDone: hasCentres,
      makePuzzle: from(hasYellowCentre, hasCentres),
      lesson: [
        { say: 'Four centres are left, and they have a fixed order. How do you know it? Ask a corner! This one says: {white}, {green} and {red} are neighbours.', start: '', glow: 'corner' },
        { say: 'So {green} has {red} on one side and {orange} on the other. And {blue} is across from {green}.' },
        { say: 'Lay the cube on its side, with {white} on the left. Do z.', start: 'z2', do: 'z' },
        { say: 'Now the four sides go round like a wheel, and the lift works for all of them. {Red} comes first, on top.', start: `z' ${PIECE_DOWN}`, glow: 'passenger', do: 'lift' },
        { say: 'This centre is whole. Roll it to the back with x. Now you can build its neighbour on top.', do: 'x' },
        { say: 'Which colour is on top now? It must be a neighbour of the one at the back. If you are not sure, ask a corner.' },
        { say: 'When three are whole, the last one is whole as well. There is nowhere else for its pieces to be!' },
      ],
    },
    {
      id: 'master-5',
      title: 'Twin edges',
      goal: 'Bring twins together until only two edges are left',
      hints: 'method',
      stage: 'twins',
      steps: byMethod(hasTwins),
      isDone: hasTwins,
      makePuzzle: (difficulty, random) => {
        const isReady = difficulty === 'easy' ? hasPairsFrom(6) : hasCentres;
        return from(isReady, hasTwins, { prepare: standing(isReady) })(difficulty, random);
      },
      lesson: [
        { say: 'All the centres are done. Now the edges: these two are twins, and together they make one edge.', start: 'z2', glow: 'frontEdge' },
        { say: 'Outside layers never pull twins apart. Try it with R and U, and watch the edges travel.', do: 'R U' },
        { say: 'These twins are apart. One is high at the front left, the other is low at the front right.', start: TWINS_APART, glow: 'nextTwins' },
        { say: 'Watch how they meet. It is called the handshake.', watch: 'handshake' },
        { say: 'Your turn! Slide the two top layers, take the pair away, and slide back.', start: TWINS_APART, do: 'handshake' },
        { say: 'One more thing. The edge at the top right comes down in their place, and it is pulled apart. So first put an edge there that is not a pair yet.', start: TWINS_APART, glow: 'topRight' },
        { say: 'Twins somewhere else? Bring them to the front with outside layers. Here R does it.', start: `${TWINS_APART} R'`, glow: 'nextTwins', do: 'R' },
        { say: 'One high at the left, one low at the right. Shake hands!', do: 'handshake' },
      ],
    },
    {
      id: 'master-6',
      title: 'The last twins',
      goal: 'Pair the last two edges',
      hints: 'method',
      stage: 'lastTwins',
      steps: byMethod(isReduced),
      isDone: isReduced,
      makePuzzle: from(hasTwins, isReduced, { prepare: standing(hasTwins) }),
      lesson: [
        { say: 'Only two edges are left, so there is no loose edge to put at the top right. The handshake would break a pair. We need something new.', start: LAST_TWINS_APART, glow: 'looseEdges' },
        { say: 'This time both twins are high: one at the front left, and one at the front right.', glow: 'nextTwins' },
        { say: 'This is the flip-flop. It begins and ends like the handshake, and in the middle it turns an edge over.', watch: 'flipFlop' },
        { say: 'Now you! At the end both edges are pairs, at the same moment.', start: LAST_TWINS_APART, do: 'flipFlop' },
        { say: 'Is one twin high and the other low? Turn one of the edges over with outside layers, and bring it back the other way round.' },
      ],
    },
    {
      id: 'master-7',
      title: 'Just like a 3×3',
      goal: 'Finish it like your 3×3',
      hints: 'method',
      stage: 'lastEdges',
      steps: byMethod(isSolved),
      isDone: isSolved,
      makePuzzle: (difficulty, random) => fromSmall({ easy: hasTwoLayers, normal: hasFirstLayer, challenge: isReduced }[difficulty], isSolved)(difficulty, random),
      lesson: [
        { say: 'Look closely. Every centre has one colour, so think of it as one big piece.', start: 'z2', glow: 'centres' },
        { say: 'And every pair of twins is one edge. So this is a 3×3 with a wide middle!', glow: 'edges' },
        { say: "From now on, turn only the outside layers. Zib's twist works just as before.", start: ONE_TWIST_LEFT, do: 'twist' },
        { say: 'And so does the right slide. Both twins go home together.', start: SLIDE_RIGHT_LEFT, do: 'slideRight' },
        { say: 'Daisy, cross, corners, middle, sandwich, sunny, swap, carousel. You know them all!' },
      ],
    },
    {
      id: 'master-8',
      title: 'The upside-down edge',
      goal: 'Flip one edge, and make the {yellow} cross',
      hints: 'method',
      stage: 'yellowCross',
      steps: byMethod(hasYellowCross),
      isDone: hasYellowCross,
      makePuzzle: fromSmall(hasTwoLayers, hasYellowCross, SEQUENCES.pancake),
      lesson: [
        { say: 'On a 3×3 you always see 0, 2 or 4 {yellow} edges on top. Here there are 3. How can that be?', start: PANCAKE_LEFT, glow: 'flipped' },
        { say: 'On a 3×3 an edge is one piece. Here it is two twins, and the inner layers moved them one by one. So the twins met the other way round!', glow: 'flipped' },
        { say: 'You did nothing strange. It happens on every second 4×4. Only an inner layer can undo it, with a long sequence: the pancake.', watch: 'pancake' },
        { say: 'Now you flip it. Follow the arrows, and look for the rhythm: between the others, the top turns twice.', start: PANCAKE_LEFT, do: 'pancake' },
        { say: 'The pancake flips the front edge, so turn the top first. Is only one edge {yellow}? Then flip the one across from it, and you get a line.' },
      ],
    },
    {
      id: 'master-9',
      title: 'The swapped edges',
      goal: 'Let two edges change places',
      hints: 'method',
      stage: 'lastEdges',
      steps: byMethod(isSolved),
      isDone: isSolved,
      makePuzzle: fromSmall(hasLastCorners, isSolved, SEQUENCES.teleport),
      lesson: [
        { say: 'So close! Only these two edges must change places. On a 3×3 that can never happen: there, at least three pieces move at once.', start: TELEPORT_LEFT, glow: 'awayEdges' },
        { say: 'It is the twins again. Two pairs of twins changed places inside the cube, and only inner layers can bring them back.', glow: 'awayEdges' },
        { say: 'This is the teleport. The front edge and the back edge change places.', watch: 'teleport' },
        { say: 'Your turn!', start: TELEPORT_LEFT, do: 'teleport' },
        { say: 'Are the two edges next to each other? Do the teleport from any side. Then a carousel finishes the job.' },
      ],
    },
    {
      id: 'master-10',
      title: 'Boss: the whole Master cube',
      goal: 'Solve a fully mixed 4×4',
      hints: 'method',
      stage: 'lastEdges',
      steps: byMethod(isSolved),
      isDone: isSolved,
      isBoss: true,
      makePuzzle: (difficulty, random) => (difficulty === 'easy'
        ? fromSmall(isReduced, isSolved)('normal', random)
        : from(() => true, isSolved)('normal', random)),
      lesson: [
        { say: 'You know every step now. First the centres: {white}, {yellow}, and then the four neighbours.' },
        { say: 'Then the twins: handshakes, and a flip-flop for the last two edges.' },
        { say: 'Then turn it like a 3×3. If one edge is upside down, make a pancake. If two edges are swapped, use the teleport.' },
        { say: 'It is the longest trip of all, and your cube is saved all the time. You can solve it over many days. Ready?' },
      ],
    },
  ],
};
