// The colours of the cube. Change a colour, save this file, and reload the game!
//
// Each letter is a side of a solved cube: U is up, D is down, L is left,
// R is right, F is front and B is back.
//
//   name      what the theme is called
//   needs     how it opens. Leave it out, and the theme is open from the start.
//             You can use the same rules as in badges.js
//   body      the plastic between the stickers
//   words     what Zib calls each colour. Use one word for each
//   stickers  the colours, written as # and six letters or numbers.
//             Every sticker needs a colour that looks different from the others

export const themes = {
  classic: {
    name: 'Classic',
    body: '#17161d',
    words: { U: 'white', D: 'yellow', F: 'green', B: 'blue', R: 'red', L: 'orange' },
    stickers: {
      U: '#f7f5ef',
      D: '#ffcf1f',
      F: '#12a150',
      B: '#1d62e0',
      R: '#d8262f',
      L: '#ff7a14',
    },
  },

  candy: {
    name: 'Candy',
    needs: { stars: 6 },
    body: '#4b2a3f',
    words: { U: 'cream', D: 'lemon', F: 'mint', B: 'blueberry', R: 'ruby', L: 'peach' },
    stickers: {
      U: '#fff6e6',
      D: '#ffdc3d',
      F: '#5fd9a0',
      B: '#4f56c8',
      R: '#d81e4f',
      L: '#ff9466',
    },
  },

  ocean: {
    name: 'Ocean',
    needs: { level: 'spark-10' },
    body: '#0f2536',
    words: { U: 'pearl', D: 'sandy', F: 'green', B: 'blue', R: 'coral', L: 'turquoise' },
    stickers: {
      U: '#f4fbfb',
      D: '#eec35a',
      F: '#1b8a4b',
      B: '#1b4bb8',
      R: '#f2513f',
      L: '#35cfd2',
    },
  },

  galaxy: {
    name: 'Galaxy',
    needs: { puzzles: 1, size: 3, whole: true },
    body: '#0a0918',
    words: { U: 'silver', D: 'golden', F: 'teal', B: 'indigo', R: 'magenta', L: 'orange' },
    stickers: {
      U: '#e6e9fb',
      D: '#ffc62e',
      F: '#14a08c',
      B: '#3a35b5',
      R: '#cf2f9c',
      L: '#ff6a2b',
    },
  },

  neon: {
    name: 'Neon',
    needs: { stars: 45 },
    body: '#050507',
    words: { U: 'white', D: 'yellow', F: 'green', B: 'blue', R: 'pink', L: 'orange' },
    stickers: {
      U: '#ffffff',
      D: '#f4f51a',
      F: '#1fe05a',
      B: '#1766ff',
      R: '#ff2a86',
      L: '#ff8410',
    },
  },
};
