/** Opens the text of a file as if it were in my-stuff. */
export const load = (text) => import(`data:text/javascript;charset=utf-8,${encodeURIComponent(text)}`);

/** Reads a file of the game folder, in the terminal and in the browser. */
export async function readText(path) {
  const address = new URL(`../../${path}`, import.meta.url);
  if (typeof document !== 'undefined') return (await fetch(address)).text();
  const { readFile } = await import('node:fs/promises');
  return readFile(address, 'utf8');
}
