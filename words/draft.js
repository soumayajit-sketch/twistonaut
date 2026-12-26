// The sentence she is writing in the Free Writer. Everything here only changes
// text. Nothing judges it: she is the writer.

export const LONGEST_DRAFT = 120; // Letters. Long enough for four rows.

const ENDING = /[.!?]+$/;
const withoutEnding = (text) => text.replace(ENDING, '');

/** Add the words of a row. An ending such as a full stop moves along to the new end. */
export function addWords(text, words) {
  const more = [withoutEnding(text), ...words].filter(Boolean).join(' ') + (text.match(ENDING)?.[0] ?? '');
  return more.length <= LONGEST_DRAFT ? more : text;
}

export function removeLastWord(text) {
  return ENDING.test(text) ? withoutEnding(text) : text.split(' ').slice(0, -1).join(' ');
}

/** Change the first letter to a capital, or back again. */
export function switchCapital(text) {
  if (!text) return text;
  const first = text[0];
  return (first === first.toUpperCase() ? first.toLowerCase() : first.toUpperCase()) + text.slice(1);
}

/** Choose how the sentence ends. The same sign again takes it away. */
export function switchEnding(text, sign) {
  if (!text) return text;
  return withoutEnding(text) + (text.endsWith(sign) ? '' : sign);
}
