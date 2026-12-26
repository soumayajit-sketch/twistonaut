// Everything in my-stuff that needs a little care, for the notice at the start.

import { badgeList } from '../prizes/badge-list.js';
import { themeList } from '../prizes/theme-list.js';
import { wordLists } from '../words/word-maker.js';
import { cubeList } from './cube-list.js';
import { levelList } from './level-list.js';
import { messageList } from './message-list.js';
import { patternList } from './pattern-list.js';
import { shortcutList } from './shortcut-list.js';
import { tuneList } from './tune-list.js';

const LISTS = [cubeList, themeList, messageList, tuneList, levelList, patternList, badgeList, wordLists, shortcutList];

/** A list of messages. Each one begins with the name of the file. */
export const findProblems = () => LISTS.flatMap(({ problems }) => problems);
