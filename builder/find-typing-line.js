// Finds the line of a typing mistake. When a file cannot open, browsers often do
// not tell us the line. So we show them the text once more, in a way that makes
// them say it.

/** Gives { line, isMissing }. `line` is null if we cannot find out. */
export async function findTypingLine(address, error) {
  const known = lineFrom(error.stack, address);
  if (known) return { line: known, isMissing: false };
  if (typeof document === 'undefined') return { line: null, isMissing: error.code === 'ERR_MODULE_NOT_FOUND' };
  try {
    const answer = await fetch(address, { cache: 'no-cache' });
    if (!answer.ok) return { line: null, isMissing: true };
    return { line: error.name === 'SyntaxError' ? askBrowser(await answer.text()) : null, isMissing: false };
  } catch {
    return { line: null, isMissing: true };
  }
}

/** Browsers write places as "themes.js:12" or "themes.js:12:5". */
function lineFrom(stack, address) {
  const [, name] = /([^/]+)$/.exec(address);
  const [, line] = new RegExp(`${name.replace('.', '\\.')}[^\\s:]*:(\\d+)`).exec(stack ?? '') ?? [];
  return line ? Number(line) : null;
}

/** The text goes inside a function that nobody calls, so it is only read and never run. */
function askBrowser(text) {
  let line = null;
  const listen = (event) => {
    line = event.lineno || null;
    event.preventDefault(); // We already tell her about it in friendlier words.
  };
  const script = document.createElement('script');
  script.textContent = `(function () { ${text.replace(/^export /gm, '')}\n});`;
  window.addEventListener('error', listen);
  document.head.append(script);
  window.removeEventListener('error', listen);
  script.remove();
  return line && Math.min(line, text.trimEnd().split('\n').length);
}
