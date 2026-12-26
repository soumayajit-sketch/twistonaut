// The badges she can earn. Add your own at the end of the list!
//
//   id     a short name that no other badge has. Never change it later,
//          because the game remembers earned badges by their id
//   name   what the badge is called. {white} becomes the word of her theme
//   how    what to do for it. Leave it out, and the game writes it for you
//   icon   a picture from ui/icons.js, such as 'star', 'heart' or 'clock'
//   needs  the rule. Use one of these:
//
//     { level: 'explorer-3' }   finish this level (the ids are in the lessons folder)
//     { stars: 30 }             have this many stars
//     { threeStars: 5 }         have three stars on this many levels
//     { puzzles: 10 }           finish this many puzzles
//     { dailies: 5 }            finish the daily puzzle on this many days
//     { sentences: 10 }         make this many sentences on the Word Cube
//     { strongSkills: 1 }       reach "Strong" in this many skills
//
//   With `puzzles` you can ask for more. Mix them as you like:
//
//     size: 3           only this cube size
//     whole: true       only whole mixed cubes, not a part of one
//     noHints: true     without any hints
//     inTime: true      only timed tests, finished in time
//     turnsUpTo: 120    in this many turns or fewer
//     turnsFrom: 150    in this many turns or more

export const badges = [
  { id: 'first-solve', name: 'First one home', icon: 'home', needs: { puzzles: 1 } },
  { id: 'white-cross', name: 'First {white} cross', icon: 'add', needs: { level: 'explorer-3' } },
  { id: 'no-hints', name: 'No hints', how: 'Solve a whole mixed cube without any hints', icon: 'hint', needs: { puzzles: 1, whole: true, noHints: true } },
  { id: 'spark-boss', name: 'Spark pilot', icon: 'cube', needs: { level: 'spark-10' } },
  { id: 'explorer-boss', name: 'Explorer pilot', icon: 'cube', needs: { level: 'explorer-10' } },
  { id: 'master-boss', name: 'Master pilot', icon: 'cube', needs: { level: 'master-10' } },
  { id: 'tidy-turner', name: 'Tidy turner', icon: 'star', needs: { threeStars: 5 } },
  { id: 'few-turns', name: 'Straight to the point', icon: 'right', needs: { puzzles: 1, size: 3, whole: true, turnsUpTo: 120 } },
  { id: 'long-way', name: 'Kept going', how: 'Finish a puzzle that took 150 turns or more', icon: 'heart', needs: { puzzles: 1, turnsFrom: 150 } },
  { id: 'strong-skill', name: 'Strong hands', icon: 'chart', needs: { strongSkills: 1 } },
  { id: 'cool-clock', name: 'Cool under the clock', how: 'Finish a timed test before the time is up', icon: 'clock', needs: { puzzles: 1, inTime: true } },
  { id: 'daily-5', name: 'Daily visitor', icon: 'calendar', needs: { dailies: 5 } },
  { id: 'word-hunter', name: 'Word hunter', icon: 'book', needs: { level: 'words-2' } },
  { id: 'writer', name: 'Sentence maker', icon: 'pencil', needs: { sentences: 10 } },
];
