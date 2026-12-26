# Build it yourself

This game is made of files, and a file is only text. When you change the text, you change the game. Here are ten missions. The first ones are small, and the last one is an adventure.

You can read this page in the game too: open the Builder's Lab and press Missions.

## Before you begin

1. Find the game folder on your computer. Inside it is a folder called `my-stuff`. Everything you change in these missions is in there.
2. Make a copy of `my-stuff` and call it `my-stuff-copy`. If a file ever gets into a big knot, you can take the old one from there.
3. Start the game, and open the Builder's Lab.

## How to change a file

1. **Right-click** the file, choose "Open with", and then Notepad. (Please do not double-click it. Then Windows tries to run the file, and that is not what we want.)
2. Read the notes at the top first. Lines that begin with `//` are for people, and the computer skips them.
3. Change something small.
4. Save it with Ctrl + S.
5. Go to the Builder's Lab and press "Look at my files again".

## When the Lab says "Needs a little care"

That happens to every programmer, every day. Nothing is broken: the game leaves out the part with the problem and plays on. The message tells you the file and often the line. These are the usual reasons:

- A comma is missing at the end of a line, before the next part begins.
- A quote mark is missing. A text begins and ends with one: `'like this'`.
- A bracket is missing. Every `{` needs a `}`, and every `[` needs a `]`.
- There is an apostrophe inside a text. Then use the other quote marks: `"It's me!"`.

Ctrl + Z in Notepad takes back your last change.

## Mission 1: Change the colours of the cube

- **Goal:** the orange side of your cube becomes pink.
- **Open:** `my-stuff/themes.js`
- **Hint:** look at the first theme, `classic`. A colour is a `#` and six letters or numbers. Which side is orange? The line with `words` tells you. A nice pink is `#ff6fb5`. Zib should know the new name too!
- **Check it:** look at your files again. If your theme is Classic, you see the pink side when you drag the cube in Free play.

## Mission 2: Write a new message for Zib

- **Goal:** Zib says something that you wrote.
- **Open:** `my-stuff/messages.js`
- **Hint:** the list called `lab` has what Zib says at the top of the Builder's Lab. Copy one of the lines, and change the words between the quote marks.
- **Check it:** find `my-stuff/messages.js` in the Lab, and open "Read them all". Then look at your files a few times, until Zib picks yours.

## Mission 3: Create a theme

- **Goal:** a new theme with six colours of your own.
- **Open:** `my-stuff/themes.js`
- **Hint:** copy the whole `classic` theme, from its name to the `},` at its end. Paste it just below. Give the copy a new name in both places, and then change the colours one by one. Choose six colours that look different from each other.
- **Check it:** press "See the themes" in the Lab, and choose yours.

## Mission 4: Add a victory sound

- **Goal:** your own little tune plays when a cube is solved.
- **Open:** `my-stuff/sounds.js`
- **Hint:** the notes go up like stairs: C D E F G A B, and then the next C. The number says how high they are, so C5 is higher than C4. Begin with three or four notes.
- **Check it:** press Listen next to your tune. The game picks one of the tunes each time, so make yours sing!

## Mission 5: Design a level from a list of moves

- **Goal:** a level that you made, with your own mix of turns.
- **Open:** `my-stuff/levels.js`
- **Hint:** first try your moves in the Lab, where it says "Try some moves". Do you like how the cube looks? Then write them into a new level. Three or four moves are already a real puzzle.
- **Check it:** your level is in the Lab, with a Play button. Can you win three stars? Can somebody in your family?

## Mission 6: Create a badge

- **Goal:** a badge that you can really earn.
- **Open:** `my-stuff/badges.js`
- **Hint:** the notes at the top explain every rule. Choose a rule that takes a little work, such as finishing three puzzles. Do not forget the `id`: no other badge may have the same one.
- **Check it:** press "See the badges" in the Lab, and find yours at the end. Then play until you earn it.

## Mission 7: Add a keyboard shortcut

- **Goal:** one key makes a whole list of turns.
- **Open:** `my-stuff/shortcuts.js`
- **Hint:** choose a key that the game does not use yet, such as `g`. If you choose a key that is taken, the Lab tells you which letters are free.
- **Check it:** open Free play and press your key. Now hold Shift and press it again: it goes backwards! The Help card shows your key too.

## Mission 8: Make a cube pattern

- **Goal:** a checkerboard on the 3×3.
- **Open:** `my-stuff/patterns.js`
- **Hint:** on a checkerboard, neighbours have different colours. Try only half turns, such as `R2`, on sides that are opposite each other. Do both sides of one pair, then both sides of the next pair. Use "Try some moves" in the Lab until it looks right.
- **Check it:** your pattern is in the Lab, with a Watch button.

## Mission 9: Add your own words and make a sentence puzzle

- **Goal:** the Word Cube knows a sentence of yours, and you have a level that asks for it.
- **Open:** `my-stuff/words.js`, and after that `my-stuff/levels.js`
- **Hint:** find the list `sentences` in `words.js`, and the part called `medium`. A sentence there has exactly three words, and no word has more than 7 letters. The meaning is a clue, so do not say the words in it. For the level, look at "Post from Zib" in `levels.js`.
- **Check it:** in the Lab, open "How many are in each list". Is there one more in `sentences`? Then play your level.

## Mission 10: Try a 5×5

- **Goal:** a cube with 98 pieces on your Home screen.
- **Open:** `my-stuff/cubes.js`
- **Hint:** add one more line to the list. You may choose the name of the new cube.
- **Check it:** play with it, and be a researcher. What works? What does not? Make two lists before you look at the answer.

# Answers

Try it yourself first! Often there is more than one answer, and yours may be nicer.

<details>
<summary>Answer to mission 1</summary>

L is the left side, and it is orange. In the theme `classic`, change the last sticker:

```
      L: '#ff6fb5',
```

And in the line with `words`, `L: 'orange'` becomes `L: 'pink'`. Now Zib talks about the pink side.

</details>

<details>
<summary>Answer to mission 2</summary>

Add a line to the list `lab`. Mind the quote marks and the comma at the end:

```
    'Beep! A new builder is here. Hello!',
```

</details>

<details>
<summary>Answer to mission 3</summary>

This goes after the `},` of `classic`, and before `candy`:

```
  jungle: {
    name: 'Jungle',
    body: '#1d2a1a',
    words: { U: 'sand', D: 'banana', F: 'leaf', B: 'river', R: 'parrot', L: 'mango' },
    stickers: {
      U: '#fff3d6',
      D: '#ffe04a',
      F: '#3f9b3a',
      B: '#2f7fd0',
      R: '#c9243f',
      L: '#ff9a2e',
    },
  },
```

There is no `needs` in it, so this theme is open from the start.

</details>

<details>
<summary>Answer to mission 4</summary>

This goes at the end of the list, before the last `];`:

```
  {
    name: 'Happy frog',
    notes: [['C5', 1], ['C5', 1], ['G5', 2], ['A5', 1], ['G5', 3]],
  },
```

</details>

<details>
<summary>Answer to mission 5</summary>

This goes at the end of the list, before the last `];`:

```
  { name: 'Sneaky snake', size: 3, moves: "R U F' L", goal: 'Untangle the snake' },
```

To solve it, do the moves backwards, and turn each one the other way: `L' F U' R'`.

</details>

<details>
<summary>Answer to mission 6</summary>

This goes at the end of the list, before the last `];`:

```
  { id: 'warm-hands', name: 'Warm hands', how: 'Finish three puzzles, big or small', icon: 'heart', needs: { puzzles: 3 } },
```

</details>

<details>
<summary>Answer to mission 7</summary>

This goes at the end of the list, before the last `];`:

```
  { key: 'g', name: 'My magic key', moves: "R U R' U R U2 R'" },
```

</details>

<details>
<summary>Answer to mission 8</summary>

This goes at the end of the list, before the last `];`:

```
  { name: 'Checkerboard', size: 3, moves: 'R2 L2 U2 D2 F2 B2' },
```

</details>

<details>
<summary>Answer to mission 9</summary>

In `words.js`, find `sentences`, and add this at the end of `medium`:

```
    { sentence: 'My dragon giggles.', meaning: 'It tells about a big animal that finds things funny.' },
```

In `levels.js`, this goes at the end of the list, before the last `];`:

```
  { name: 'Secret letter', sentence: 'My dragon giggles.', meaning: 'It tells about a big animal that finds things funny.' },
```

</details>

<details>
<summary>Answer to mission 10</summary>

This goes at the end of the list, before the last `];`:

```
  { size: 5, name: 'Giant' },
```

**What works:** turning every layer with your mouse, the buttons and the keys. The key 4 chooses the layer in the middle. Scramble, Undo and Redo, the clock, the confetti, and the replay of your turns. Your cube is saved, too. All of this works because the engine was written for a cube of any size.

**What still needs teaching:** Zib has no hints, no lessons and no "Watch it solve" for the 5×5, and there are no stars for it. The report cannot say much about your moves. Somebody has to teach Zib a way to solve it first. For the 4×4 that way is in `solver/method-4x4.js`, and it is one of the longest files in the game!

**If you want to go on:** many 4×4 ideas work here too. First join the centres, which are 3 by 3 now. Then join the three pieces of each edge. After that, it is a 3×3 again.

</details>
