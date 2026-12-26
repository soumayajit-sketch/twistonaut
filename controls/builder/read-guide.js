// Reads a guide such as BUILD-IT-YOURSELF.md, so the game can show it on a page.
// It knows only what our guides use:
//
//   # and ##       headings
//   - and 1.       lists
//   ```            lines of code
//   ![words](file) a picture
//   <details>      a part that stays closed until she opens it, with its <summary>
//
// It gives a list of parts such as { kind: 'text', text }. The page itself is
// made in ui/guide-screen.js.

const IS_LIST = /^(?:-|(\d+)\.) (.*)$/;

export function readGuide(text) {
  const lines = text.replace(/\r/g, '').split('\n');
  const top = [];
  let parts = top; // Where new parts go. It is a different list inside <details>.
  while (lines.length > 0) {
    const line = lines.shift();
    const [, marks, title] = /^(#+) (.*)$/.exec(line) ?? [];
    const [, words, file] = /^!\[(.*)\]\((.*)\)$/.exec(line) ?? [];
    if (line.startsWith('```')) parts.push({ kind: 'code', text: takeUntil(lines, (next) => next.startsWith('```')) });
    else if (line === '<details>') {
      const more = { kind: 'more', title: /<summary>(.*)<\/summary>/.exec(lines.shift())[1], parts: [] };
      top.push(more);
      parts = more.parts;
    } else if (line === '</details>') parts = top;
    else if (marks) parts.push({ kind: 'title', level: marks.length, text: title });
    else if (file) parts.push({ kind: 'picture', words, file });
    else if (IS_LIST.test(line)) addToList(parts, IS_LIST.exec(line));
    else if (line.trim() !== '') addText(parts, line.trim(), lines);
  }
  return top;
}

function takeUntil(lines, isEnd) {
  const taken = [];
  while (lines.length > 0 && !isEnd(lines[0])) taken.push(lines.shift());
  lines.shift(); // The closing line itself.
  return taken.join('\n');
}

function addToList(parts, [, number, text]) {
  const kind = number ? 'steps' : 'list';
  if (parts.at(-1)?.kind !== kind) parts.push({ kind, items: [] });
  parts.at(-1).items.push(text);
}

/** Lines without an empty line between them belong together. */
function addText(parts, first, lines) {
  const text = [first];
  while (lines[0]?.trim() && !/^(#|```|<|!|- |\d+\. )/.test(lines[0])) text.push(lines.shift().trim());
  parts.push({ kind: 'text', text: text.join(' ') });
}

/** Cuts a line into plain, **strong** and `code` pieces: [{ kind, text }]. */
export function readPieces(text) {
  return text.split(/(\*\*.+?\*\*|`.+?`)/).filter(Boolean).map((piece) => {
    if (piece.startsWith('**') && piece.length > 4) return { kind: 'strong', text: piece.slice(2, -2) };
    if (piece.startsWith('`') && piece.length > 2) return { kind: 'code', text: piece.slice(1, -1) };
    return { kind: 'plain', text: piece };
  });
}
