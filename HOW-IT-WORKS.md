# How the game works

A computer game looks like magic, until you know the trick. Here are the tricks of this one.

## Trick 1: the cube is not a picture

The computer does not see a cube. It has a list of little pieces, and for each piece it knows two things: where it is, and which way it is turned. The part of the game that looks after this list is called the **engine**.

The picture on your screen comes afterwards. Another part, called the **view**, looks at the list and draws it. The view never decides anything. So the picture can never show a cube that is not possible.

![Your finger, a key or a button gives a move. The engine changes the list of pieces. The view draws the list.](docs/pictures/one-turn.svg)

## Trick 2: every place has three numbers

How do you tell a computer where a piece is? With three numbers. The first one, **x**, says how far right it is. The second one, **y**, says how far up. The third one, **z**, says how close it is to you.

![Three arrows start in the middle of the cube: x to the right, y up, and z towards you.](docs/pictures/three-numbers.svg)

On a 3×3 each number is -2, 0 or 2. The corner at the top, on the right and in front of you is at 2, 2, 2. The middle of the front is at 0, 0, 2.

Now watch what happens when you turn the right side. Only the pieces with x = 2 move. Their x stays the same, and the other two numbers swap places like this:

```
new y = old z
new z = old y, with the other sign
```

Try it with the corner at 2, 2, 2. It goes to 2, 2, -2: still at the top, but at the back now. Do it four times, and it is home again. That is all a turn is: swapping numbers!

In the code it looks like this. You find it in `engine/cube.js`:

```
for (const piece of this.pieces) {
  if (!move.layers.includes(piece.position[axisNumber])) continue;
  piece.position = turnVector(piece.position, move.axis, quarters);
```

In words: go through all pieces. If a piece is not in the layer that turns, skip it. If it is, give it its new place.

## Trick 3: a puzzle is always made from real turns

If you took a real cube apart and put it together anyhow, you could probably never solve it. Only one cube in twelve would work. So the game never does that. Scramble begins with a solved cube and makes real turns. Every one of them can be undone, so every puzzle has a way home.

The Word Cube works backwards too. First the finished sentence goes on a neat cube. Then the cube gets mixed.

## Trick 4: Zib digs a tunnel from both sides

How does Zib know the way on a 2×2? There are more than three million ways to mix it! Trying everything from your cube takes too long. So Zib starts at both ends: at your cube, and at the solved cube. Each time, both look one turn further. When they meet in the middle, the way is found.

![Two groups of circles grow towards each other, one from your cube and one from the solved cube, until they touch.](docs/pictures/two-tunnels.svg)

On the 3×3 and the 4×4 even that is too much. There Zib does what you do in the lessons: one stage after the other, such as the cross, then the corners. Before Zib shows you anything, the game tries it on a secret copy of your cube. If it did not work there, you would never see it.

## Trick 5: the game remembers

When you make a turn, the game writes it down. Your cube is saved as a list of moves, not as colours. When you come back tomorrow, the game takes a solved cube and makes all your turns again, in no time at all.

Everything is kept in the browser on this computer. Nothing is sent to anybody.

## Which folder does what

![The folders of the game: controls, engine and view in the middle, and around them lessons, solver, coach, words, challenge, prizes, audio, storage, ui and my-stuff.](docs/pictures/folders.svg)

- `my-stuff` has the files that are made for you. Begin here!
- `builder` reads your files, and explains kindly what needs care.
- `engine` is the cube itself: pieces, turns and scrambles.
- `view` draws the cube, the stars and the confetti.
- `controls` listens to the mouse, your fingers and the keyboard.
- `ui` has the screens, the buttons and the cards.
- `lessons` has the worlds, the levels and the hints.
- `solver` finds the way to a solved cube.
- `coach` looks back at your games and finds one good idea for you.
- `words` makes the puzzles of the Word Cube.
- `challenge` has the timed tests.
- `prizes` counts what you did, for badges and themes.
- `audio` makes the sounds. There are no sound files: the computer sings.
- `storage` saves your game.
- `tests` has hundreds of little checks. They make sure that a change does not break something else.
- `vendor` has two things that other people made and share with everybody: Three.js, which draws in 3D, and the letters you are reading.

## Look inside while it runs

You can talk to the game while you play. This works on a computer with a keyboard.

1. Open Free play.
2. Press F12. A window for builders opens. Choose "Console".
3. Write this, and press Enter:

```
twistonaut.turnSeen("R")
```

The right side turns, just as if you had pressed the key! You called a **function**. That is a little machine with a name: you give it something, and it does its job. Here are two more:

```
twistonaut.picture.celebrate()
twistonaut.puzzle.session.cube.pieces[0].position
```

The first one brings confetti. The second one shows the three numbers of a piece. Turn the cube, ask again, and see if they changed.

## Where to read first

1. `my-stuff/cubes.js` is the shortest file.
2. `engine/move.js` shows what a turn looks like for the computer.
3. `engine/cube.js` is the heart of the game.
4. `lessons/world-1.js` has everything that Zib says in your first lessons.
5. `ui/game.js` is where all the parts come together. It is long, so take your time.

You do not have to understand every word. Nobody does on the first day. Change something small, look what happens, and be curious.
