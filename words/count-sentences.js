// How many whole sentences did she make in one game on the Word Cube?

/** `words` is what a game record keeps, or null. A single word such as SUN is no sentence yet. */
export function countSentences(words) {
  if (!words) return 0;
  if (words.kind === 'story') return words.lines.length;
  const isOneWord = words.carries === 'letter' && words.sentence.every(Number.isInteger);
  return isOneWord ? 0 : 1;
}
