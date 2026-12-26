// What Zib says in a hint. Each kind of step has:
//
//   ask     a question that makes her think
//   look    what to notice about the glowing pieces
//   why     why the turn helps. A list gives one reason for each move.
//
// {white}, {yellow}, {green}, {blue}, {red} and {orange} become the colours of
// the theme she is using. Write {White} at the start of a sentence.

const TWIST_WHY = [
  'This lifts the gap up to the top.',
  'This slides the corner into the gap.',
  'This brings the gap back down, with the corner inside.',
  'This turns the top back, ready for another go.',
];
const SUNNY_WHY = [
  'This lifts two {white} corners up. Do not worry, they are coming back.',
  'They ride around the top.',
  'The right side comes down again.',
  'The top moves on.',
  'Up once more.',
  'A big ride, half way round.',
  'Everything comes home, and three corners have twisted.',
];
const SWAP_WHY = [
  'This sequence breaks the cube on purpose, then mends it.',
  'One corner is lifted out of the way.',
  'The right side goes back.',
  'The back makes room.',
  'Another corner is picked up.',
  'The front goes back.',
  'The right side goes back too.',
  'The back returns.',
  'And the corners land in their new places.',
];

const slideWhy = (side) => [
  'The edge steps away from its gap.',
  'A {white} corner comes up to fetch it. It is only visiting.',
  'The edge comes back along the top.',
  `The ${side} side goes down. Look: the corner and the edge are a pair now!`,
  'The pair moves out of the way.',
  'The front opens the gap.',
  'The pair slides over the gap.',
  'And in they go, both together!',
];
const RESCUE_WHY = [
  'The top moves on.',
  'The right side lifts the stuck edge up.',
  'It rides away along the top.',
  'The right side goes down again.',
  'The top moves on.',
  'The front makes room.',
  'Another edge moves over the gap.',
  'It goes in, and the stuck edge is free!',
];
const SANDWICH_WHY = [
  'The first slice of bread: the front turns.',
  "Now the filling. It is Zib's twist!",
  'The top moves on.',
  'The right side comes back.',
  'The top turns back.',
  'The other slice of bread: the front turns back, and everything below is mended.',
];
const CAROUSEL_WHY = [
  'The front flips over.',
  'The top moves one step.',
  'The left side turns down.',
  'The right side turns down too. Now only the middle is different.',
  'The front flips again.',
  'The left side comes back.',
  'And the right side too.',
  'The top moves one more step.',
  'The last flip, and three edges have changed chairs!',
];

const LIFT_WHY = [
  'Two layers go up together, and the piece rides along.',
  'The top turns, and the piece moves to the left, where it is safe.',
  'The two layers come back down. Every other centre is just as before.',
];
const HANDSHAKE_WHY = [
  'The two layers on top slide to the right. Now the twins stand together at the front right!',
  'The right side carries the pair up to the top.',
  'The top moves the pair away, and an edge that is not a pair yet takes its place.',
  'The right side comes back down.',
  'The two layers slide back, and all centres are whole again.',
];
const FLIP_FLOP_WHY = [
  'The two layers on top slide to the right.',
  'Now we turn the front right edge over. The right side goes up.',
  'The top moves on.',
  'The right side comes back.',
  'The front helps.',
  'The right side goes down.',
  'The front goes back.',
  'The right side comes back, and the edge is upside down now.',
  'The two layers slide back. Look, both edges are pairs!',
];
const PANCAKE_WHY = [
  'The inner layer on the right turns twice. It looks messy now, but everything will come back.',
  'The back turns twice.',
  'The top turns twice. You will do that four times.',
  'The inner layer on the left turns towards you.',
  'The top turns twice again.',
  'The inner layer on the right turns towards you.',
  'The top turns twice, for the third time.',
  'The inner layer on the right goes back.',
  'The top turns twice, for the last time.',
  'The front turns twice.',
  'The inner layer on the right turns once more.',
  'The front turns back.',
  'The inner layer on the left goes back.',
  'The back turns back.',
  'The last half turn, and only the front edge is flipped!',
];
const TELEPORT_WHY = [
  'The inner layer on the right turns twice.',
  'The top turns twice.',
  'The inner layer on the right turns twice again.',
  'The two layers on top turn twice, together.',
  'The inner layer on the right turns twice, for the last time.',
  'The second layer from the top turns twice, and the two edges have changed places!',
];

export const HINT_WORDS = {
  hold: {
    ask: 'Where is most of the {white} side? How could you hold the cube so it is at the bottom?',
    look: 'These {white} corners already belong together. We want them at the bottom.',
    why: 'Turning the whole cube mixes nothing. It only puts {white} at the bottom.',
  },
  bringGap: {
    ask: 'Which place in the bottom layer still needs its {white} corner?',
    look: 'This corner needs a home. Its gap should be at the front right, where our right hand can work.',
    why: 'Turning the whole cube brings the gap to the front right.',
  },
  aboveGap: {
    ask: 'Which {white} corner in the top layer belongs in the front right gap?',
    look: 'This is the one! Look at its three colours. It should sit right above its gap.',
    why: 'Turning the top moves the corner above its gap and leaves the bottom alone.',
  },
  twist: {
    ask: 'The corner is in the right column. Which sequence brings it in?',
    look: 'Zib\'s twist gives this corner a little twist each time. Repeat it until the corner fits.',
    why: TWIST_WHY,
  },
  rescue: {
    ask: 'Is a {white} corner stuck in the bottom layer, in the place of another one?',
    look: 'This corner is stuck below. One Zib\'s twist lifts it out to the top.',
    why: ['This lifts the stuck corner up.', 'It slides away along the top.', 'The right side comes back down.', 'The top turns back.'],
  },
  sunnyStart0: {
    ask: 'No {yellow} sticker is on top. Can you find two on the left side?',
    look: 'Turn the top until this corner is at the front left, with {yellow} looking left.',
    why: 'Starting from here, the sunny sequence twists the corners the way we need.',
  },
  sunnyStart1: {
    ask: 'One {yellow} sticker is on top. Where should that corner sit before we start?',
    look: 'Turn the top until this corner is at the front left.',
    why: 'The sunny sequence leaves the front left corner alone and twists the other three.',
  },
  sunnyStart2: {
    ask: 'Two {yellow} stickers are on top. Can you find one that looks at you?',
    look: 'Turn the top until this corner is at the front left, with {yellow} looking at you.',
    why: 'Starting from here, the sunny sequence twists the corners the way we need.',
  },
  sunny: {
    ask: 'The front left corner is ready. Which sequence turns {yellow} to the top?',
    look: 'The sunny sequence twists three of these corners. Sometimes we need it more than once.',
    why: SUNNY_WHY,
  },
  swapStart: {
    ask: 'Look at the sides of the top layer. Which side has two corners with the same colour?',
    look: 'These two match, like a pair of headlights. They should be at the back.',
    why: 'Turning the top puts the headlights at the back, where the swap sequence leaves them matching.',
  },
  swap: {
    ask: 'The headlights are at the back. Which sequence moves the last corners?',
    look: 'The swap sequence moves the top corners around and keeps {yellow} on top.',
    why: SWAP_WHY,
  },
  swapAnywhere: {
    ask: 'No side has two matching corners. What could we do to make a matching pair?',
    look: 'Do the swap sequence from any side. After it, one side will have headlights.',
    why: SWAP_WHY,
  },
  finish: {
    ask: 'So close! Which layer is just turned a little too far?',
    look: 'All these corners are in order. The top layer only needs to line up.',
    why: 'This lines up the top with the bottom.',
  },
  // ---- Only on the 3x3 ----
  holdCentre: {
    ask: 'Where is the {white} centre? How could you hold the cube so it is at the bottom?',
    look: 'This centre is the boss of the {white} side. We want it at the bottom, and {yellow} on top.',
    why: 'Turning the whole cube mixes nothing. It only puts {white} at the bottom.',
  },
  petalUp: {
    ask: 'Can you find a {white} edge in the middle layer? Which side could lift it up?',
    look: 'This edge is one turn away from being a petal.',
    why: 'This side lifts the edge, and its {white} sticker ends on top.',
  },
  petalFlip: {
    ask: 'Is there a {white} edge at the bottom? How could it get to the top?',
    look: 'This edge looks down with its {white} sticker. Two turns bring it straight up.',
    why: 'Turning a side twice carries the edge from the bottom to the top.',
  },
  petalOut: {
    ask: 'Which {white} edge looks sideways? Where should it go first?',
    look: 'The {white} sticker of this edge looks sideways. First it must go to the middle layer.',
    why: 'One turn of this side brings the edge to the middle layer. From there we can lift it.',
  },
  petalRoom: {
    ask: 'Would the next petal land on a place that is taken?',
    look: 'This edge wants to go up, but a petal is already sitting there.',
    why: 'Turning the top moves the other petal away and makes room.',
  },
  petalMatch: {
    ask: 'Look at the second colour of a petal. Which centre has the same colour?',
    look: 'The side colour of this petal should be above the centre with the same colour.',
    why: 'Turning the top brings the petal above its own centre.',
  },
  petalDown: {
    ask: 'Is there a petal that matches the centre below it?',
    look: 'This petal matches its centre. It can go down to {white}.',
    why: 'Turning the side twice carries the petal from the top to the bottom.',
  },
  bringCentre: {
    ask: 'Can you find an edge on top without {yellow}? Which centre matches its side colour?',
    look: 'This edge belongs in the middle layer. Hold the cube so that its matching centre is in front.',
    why: 'Turning the whole cube brings the matching centre to the front.',
  },
  edgeAbove: {
    ask: 'Which edge on top has the colour of the front centre on its side?',
    look: 'Put this edge above the front centre, so that they make a line of one colour.',
    why: 'Turning the top brings the edge above its matching centre.',
  },
  slideRight: {
    ask: 'The front edge matches its centre. Look at its colour on top: does it go left or right?',
    look: 'This edge goes to the right. The right slide takes it there.',
    why: slideWhy('right'),
  },
  slideLeft: {
    ask: 'The front edge matches its centre. Look at its colour on top: does it go left or right?',
    look: 'This edge goes to the left. The left slide takes it there.',
    why: slideWhy('left'),
  },
  bringStuck: {
    ask: 'Every edge on top has {yellow}. Is one of the others stuck in the middle layer?',
    look: 'This edge is stuck. Bring it to the front right, and we can get it out.',
    why: 'Turning the whole cube brings the stuck edge to the front right.',
  },
  edgeRescue: {
    ask: 'The stuck edge is at the front right. Which sequence puts another edge there?',
    look: 'The right slide puts another edge in this place, and this one pops out on top.',
    why: RESCUE_WHY,
  },
  sandwichAnywhere: {
    ask: 'Only the centre is {yellow} on top. Which sequence turns the {yellow} edges?',
    look: 'These edges all need turning. Make a sandwich from any side, and a hook appears.',
    why: SANDWICH_WHY,
  },
  sandwichStartHook: {
    ask: 'Two {yellow} edges make a hook. Where should the hook be before we start?',
    look: 'Turn the top until the hook is at the back and the left.',
    why: 'Turning the top puts the hook at the back left. Then one sandwich makes it a line.',
  },
  sandwichStartLine: {
    ask: 'Two {yellow} edges make a line. How should the line lie before we start?',
    look: 'Turn the top until this line lies from left to right.',
    why: 'With the line from left to right, one sandwich makes the cross.',
  },
  sandwich: {
    ask: 'The {yellow} edges are ready. Which sequence turns the others?',
    look: "Make a sandwich: the front, then Zib's twist, then the front back.",
    why: SANDWICH_WHY,
  },
  lineUp: {
    ask: 'Every side has headlights. Do they match the centres?',
    look: 'These corners are in order. The top only has to turn until they match the centres.',
    why: 'This lines up the corners with the centres.',
  },
  carouselStart: {
    ask: 'Is one of the last edges home already? Where should it be before we start?',
    look: 'This edge is home. Turn the whole cube until it is at the back.',
    why: 'The carousel moves the front, left and right edges. At the back this one is safe.',
  },
  carousel: {
    ask: 'The finished edge is at the back. Which sequence moves the other three?',
    look: 'The carousel gives these three edges a ride. Sometimes they need two rides.',
    why: CAROUSEL_WHY,
  },
  carouselAnywhere: {
    ask: 'No edge is home yet. What could we do to bring one home?',
    look: 'Do the carousel from any side. After it, one edge is home.',
    why: CAROUSEL_WHY,
  },
  // ---- Only on the 4x4 ----
  // {colour} is the colour of the centre she is building.
  centreTop: {
    ask: 'Where are the {white} centre pieces? Which side could be the top?',
    look: 'We build the first centre on top. Hold the cube so that it is easy to bring this {white} piece up.',
    why: 'Turning the whole cube mixes nothing. Held like this, the {white} pieces have a short way to the top.',
  },
  centreDown: {
    ask: 'One centre is whole. Which colour lives on the opposite side?',
    look: 'This centre is finished. Hold it at the bottom, and build the opposite one on top. That one is {colour}.',
    why: 'At the bottom the finished centre is safe, because the lift only changes the front and the top.',
  },
  centreLay: {
    ask: 'Four centres are left, and they go round the cube like a wheel. How could you hold it to reach them all?',
    look: 'Lay the cube on its side, with {white} on the left and {yellow} on the right. The next centre is {colour}.',
    why: 'Now the four other sides go round like a wheel, and the lift never touches {white} or {yellow}.',
  },
  centreRoll: {
    ask: 'That centre is whole. Which colour is its neighbour? A corner piece can tell you.',
    look: 'Roll the finished centre away from the front and the top. The next one we build is {colour}.',
    why: 'Rolling the whole cube keeps {white} on the left. The finished centres are safe, and there is room on top for {colour}.',
  },
  centreSide: {
    ask: 'On which side can you find the next {colour} centre piece?',
    look: 'This {colour} piece should be on the front, because the lift starts there.',
    why: 'Turning the whole cube brings this piece to the front.',
  },
  centreAim: {
    ask: 'A {colour} piece is on the front. Where must it wait for the lift?',
    look: 'One piece waits at the bottom right of the front centre. Two pieces wait on the right, one above the other.',
    why: 'Turning the front carries the piece to the place where the lift picks it up.',
  },
  centreAimBelow: {
    ask: 'A {colour} piece is at the bottom of the cube. Could the lift go down two floors?',
    look: 'This piece must be in one of the two layers on the right, because those layers will fetch it.',
    why: 'Turning the bottom carries the piece into the lift.',
  },
  centreAimBack: {
    ask: 'A {colour} piece hides on the back. Which layers could bring it to the top?',
    look: 'This piece must be in one of the two layers on the right, because those layers will fetch it.',
    why: 'Turning the back carries the piece into the lift.',
  },
  centreRoom: {
    ask: 'The {colour} piece is ready for the lift. Is there room for it on top?',
    look: 'This piece takes the place at the back left of the top centre. Two pieces take the whole left side.',
    why: 'Turning the top puts another colour in that place, so no {colour} piece has to leave.',
  },
  lift: {
    ask: 'A {colour} piece waits at the bottom right of the front centre. How does it get to the top?',
    look: 'The lift takes this piece up, and brings a piece of another colour down.',
    why: LIFT_WHY,
  },
  bigLift: {
    ask: 'Two {colour} pieces wait on the right, one above the other. How can they go up together?',
    look: 'The big lift takes both of them up. It is the lift, with two turns of the top.',
    why: ['Two layers go up together, and both pieces ride along.', 'The top turns twice. Now both pieces are on the left, where they are safe.', 'The two layers come back down. Every other centre is just as before.'],
  },
  deepLift: {
    ask: 'A {colour} piece waits at the bottom of the cube. How far is it to the top?',
    look: 'The bottom is two floors down. So the two layers on the right turn twice.',
    why: ['Two turns bring this piece from the bottom all the way up.', 'The top turns, and the piece moves to the left, where it is safe.', 'The two layers go back. Every other centre is just as before.'],
  },
  bigDeepLift: {
    ask: 'Two {colour} pieces wait at the bottom, one behind the other. How can they go up together?',
    look: 'The bottom is two floors down, so the two layers on the right turn twice. The top turns twice as well.',
    why: ['Two turns bring both pieces from the bottom all the way up.', 'The top turns twice. Now both pieces are on the left, where they are safe.', 'The two layers go back. Every other centre is just as before.'],
  },
  backLift: {
    ask: 'A {colour} piece waits on the back. Which way must the lift turn to fetch it?',
    look: 'From the back, the two layers on the right come over the top towards you.',
    why: ['The two layers turn towards you, and the piece comes up from the back.', 'The top turns, and the piece moves to the left, where it is safe.', 'The two layers go back. Every other centre is just as before.'],
  },
  bigBackLift: {
    ask: 'Two {colour} pieces wait on the back, one above the other. How can they go up together?',
    look: 'From the back, the two layers on the right come over the top towards you. The top turns twice.',
    why: ['The two layers turn towards you, and both pieces come up from the back.', 'The top turns twice. Now both pieces are on the left, where they are safe.', 'The two layers go back. Every other centre is just as before.'],
  },
  twinsHold: {
    ask: 'Can you find two twins that are easy to bring to the front?',
    look: 'These two are twins: they have the same two colours. Turn the whole cube, and they are closer to their places.',
    why: 'Turning the whole cube mixes nothing. It only brings the twins closer to the front.',
  },
  twinsMove: {
    ask: 'Which two edge pieces have the same two colours? One should be high at the front left, the other low at the front right.',
    look: 'These two are twins. Outside layers can move them, and they never pull a finished pair apart.',
    why: 'This brings a twin closer to its place: one high at the front left, the other low at the front right.',
  },
  looseEdge: {
    ask: 'The twins are ready. Which edge will come down in their place? Look at the top right.',
    look: 'The edge at the top right comes down, and it will be pulled apart. So put one there that is not a pair yet, like this one.',
    why: 'Now an edge that is not a pair waits at the top right. No finished pair gets lost.',
  },
  handshake: {
    ask: 'One twin is high at the front left, the other is low at the front right. How do they meet?',
    look: 'The handshake brings these twins together, and takes them to the top as one edge.',
    why: HANDSHAKE_WHY,
  },
  lastTwinsHold: {
    ask: 'Only two edges are left. Can you hold the cube so that they are easy to reach?',
    look: 'Turn the whole cube, and these last twins are closer to the front.',
    why: 'Turning the whole cube mixes nothing. It only brings the twins closer to the front.',
  },
  lastTwinsMove: {
    ask: 'Only two edges are left. One belongs at the front left and one at the front right. What should be high?',
    look: 'These two are twins. This time both must be high: one at the front left, and one at the front right.',
    why: 'This brings the last twins closer to their places, both of them high.',
  },
  flipFlop: {
    ask: 'The last twins are both high. Which sequence brings them together?',
    look: 'The flip-flop turns the front right edge over, and then both edges find their twins at the same time.',
    why: FLIP_FLOP_WHY,
  },
  pancakeStart: {
    ask: 'Count the {yellow} edges on top. Is it 1 or 3? On a small cube that never happens!',
    look: 'This edge is the odd one. Turn the top until it is at the front.',
    why: 'The pancake flips the front edge and nothing else. So the edge must be at the front.',
  },
  pancake: {
    ask: 'One edge is upside down. Which sequence can flip a single edge?',
    look: 'This edge is a pancake that landed upside down. The long pancake sequence flips it, and changes nothing else.',
    why: PANCAKE_WHY,
  },
  teleportStart: {
    ask: 'Exactly two edges must change places, and they are across from each other. How should you hold the cube?',
    look: 'Hold the cube so that one of these edges is at the front and the other is at the back.',
    why: 'The teleport lets the front edge and the back edge change places.',
  },
  teleport: {
    ask: 'Only these two edges must change places. On a small cube that never happens! Which sequence helps?',
    look: 'The teleport lets the front edge and the back edge change places, and nothing else.',
    why: TELEPORT_WHY,
  },
  teleportAnywhere: {
    ask: 'Two edges next to each other must change places. What could we try?',
    look: 'Do the teleport from any side. After it, three edges are left, and you know the carousel.',
    why: TELEPORT_WHY,
  },
  short: {
    ask: 'What would you turn next?',
    look: 'These pieces are in the layer to turn next.',
    why: 'This way is short, but hard to follow. A computer found it by trying very many turns.',
  },

  few: {
    ask: 'Look for the biggest part that already matches. Which layer does not agree with it?',
    look: 'These pieces are in the layer to turn next.',
    why: 'This turn brings the colours closer together.',
  },

  shortest: {
    ask: 'Find two corners that already match. Which layer does not agree with them?',
    look: 'These corners are in the layer to turn next.',
    why: 'This turn brings the colours closer together.',
  },
};

export const STAGE_WORDS = {
  white: 'Building the {white} layer',
  yellow: 'Turning {yellow} to the top',
  last: 'Moving the last corners home',
  daisy: 'Making the daisy',
  cross: 'Building the {white} cross',
  corners: 'Bringing the {white} corners home',
  middle: 'Filling the middle layer',
  yellowCross: 'Making the {yellow} cross',
  yellowFace: 'Turning the whole top {yellow}',
  lastCorners: 'Moving the last corners home',
  lastEdges: 'Moving the last edges home',
  whiteCentre: 'Building the {white} centre',
  yellowCentre: 'Building the {yellow} centre',
  centres: 'Building the four centres on the sides',
  twins: 'Bringing the twins together',
  lastTwins: 'Bringing the last twins together',
  whole: 'The whole puzzle',
  shortest: 'The shortest way',
  short: 'A short way',
  few: 'Only a few turns to go',
};

const COLOURS = { white: 'U', yellow: 'D', green: 'F', blue: 'B', red: 'R', orange: 'L' };

/** `layer` is the side she built first. Its colour then takes the place of {white}. */
export function fillWords(text, theme, layer = 'U') {
  const opposite = { U: 'D', D: 'U', L: 'R', R: 'L', F: 'B', B: 'F' }[layer];
  const { [layer]: white, [opposite]: yellow } = theme.words;
  const capital = (word) => word[0].toUpperCase() + word.slice(1);
  const words = { ...Object.fromEntries(Object.entries(COLOURS).map(([name, side]) => [name, theme.words[side]])), white, yellow };
  return text
    .replace(/\b([Aa]) \{(\w+)\}/g, (whole, a, name) => (/^[aeiou]/i.test(words[name] ?? '') ? `${a}n {${name}}` : whole)) // "an orange edge"
    .replace(/\{(\w+)\}/g, (whole, name) => words[name] ?? (words[name.toLowerCase()] ? capital(words[name.toLowerCase()]) : whole));
}

/** The words of a step. On the Word Cube every step brings its own. */
export function wordsOf(step) {
  if (step.words) return step.words;
  const { ask, look, why } = HINT_WORDS[step.kind];
  const colour = Object.keys(COLOURS).find((name) => COLOURS[name] === step.colour);
  const fill = (text) => (colour ? text.replaceAll('{colour}', `{${colour}}`) : text);
  return { ask: fill(ask), look: fill(look), why: Array.isArray(why) ? why.map(fill) : fill(why), title: STAGE_WORDS[step.stage] };
}

/** The reason for one move of a step. */
export function whyFor(step, moveNumber) {
  const { why } = wordsOf(step);
  return Array.isArray(why) ? why[moveNumber] : why;
}
