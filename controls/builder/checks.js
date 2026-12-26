// Small questions that every reader of my-stuff asks.

export const isText = (value) => typeof value === 'string' && value.trim() !== '';
export const isGroup = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Checks a list one by one. `findProblem(item, soFar)` says what needs care, or
 * null. Whatever has a problem is left out, and the others still work.
 */
export function readList(source, { file, what, findProblem }) {
  const list = [];
  const problems = [];
  source.forEach((item, i) => {
    const where = isText(item?.name) ? `"${item.name}"` : `${what} number ${i + 1}`;
    const problem = isGroup(item) ? findProblem(item, list) : `this is not a ${what} yet. Is a comma missing, or are there two?`;
    if (problem) problems.push(`${file}, ${where}: ${problem}`);
    else list.push(item);
  });
  return { list, problems };
}
