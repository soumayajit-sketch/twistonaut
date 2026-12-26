// Reads the badges from my-stuff/badges.js and checks them, so that a small
// mistake there never stops the game. A badge with a problem is left out.

import { missingList, myFiles, readMine } from '../builder/my-files.js';
import { findNeedsProblem } from './needs.js';

const FILE = 'my-stuff/badges.js';
const isText = (text) => typeof text === 'string' && text.trim() !== '';

/** Returns { list, problems }. */
export function readBadges(source = myFiles.badges.content.badges) {
  const list = [];
  const problems = Array.isArray(source) ? [] : [missingList(FILE, 'badges')];
  for (const [i, badge] of (Array.isArray(source) ? source : []).entries()) {
    const where = isText(badge?.name) ? `"${badge.name}"` : `badge number ${i + 1}`;
    const problem = findBadgeProblem(badge, list);
    if (problem) problems.push(`${FILE}, ${where}: ${problem}.`);
    else list.push(badge);
  }
  return { list, problems };
}

function findBadgeProblem(badge, others) {
  if (typeof badge !== 'object' || badge === null) return 'this is not a badge yet';
  if (!isText(badge.id)) return 'it needs an id, such as my-first-badge';
  if (others.some(({ id }) => id === badge.id)) return `another badge has the id "${badge.id}" already`;
  if (!isText(badge.name)) return 'it needs a name';
  if (badge.how !== undefined && !isText(badge.how)) return '"how" needs to be a sentence';
  return findNeedsProblem(badge.needs);
}

export const badgeList = readMine('badges', ({ badges }) => readBadges(badges));
