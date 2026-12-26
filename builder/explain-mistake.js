// Turns what the browser says about a typing mistake into words that help.

const LOOK_NEAR = 'Look at this line and at the one above it.';

/** `line` can be null, because not every browser tells us. */
export function explainMistake({ file, error, line = null, isMissing = false }) {
  if (isMissing) return `${file}: I cannot find this file. Is it in its folder, and is its name exactly like this?`;
  const where = line ? `${file}, near line ${line}` : file;
  return `${where}: ${describe(error, line)}`;
}

function describe({ name, message }, line) {
  const near = line ? ` ${LOOK_NEAR}` : '';
  const [, unknown] = /^(\S+) is not defined|variable: (\S+)$/.exec(message) ?? [];
  if (unknown) return `I do not know the word ${unknown}. If it is a text, put quote marks around it, like '${unknown}'.`;
  if (name !== 'SyntaxError') return `two parts of this list ran into each other. Often a comma is missing between them.${near}`;
  if (/end of (input|script)|after array|after property list/i.test(message)) {
    return `a bracket or a comma is missing. Every { needs a }, and every [ needs a ].${near}`;
  }
  if (/invalid or unexpected token|string literal|illegal character|escape/i.test(message)) {
    return `a quote mark is missing, or it is a curly one. A text begins and ends with the same plain mark: ' or ".${near}`;
  }
  if (/identifier/i.test(message)) {
    return `a comma or a quote mark is missing. If a text has an apostrophe inside, as in it's, put "..." around that text.${near}`;
  }
  return `there is a small typing mistake. A comma, a quote mark or a bracket is missing, or there is one too many.${near}`;
}
