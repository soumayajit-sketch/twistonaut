// Small line drawings for buttons. Each is drawn on a 24 by 24 grid.

const LINES = {
  lab: 'M9 3h6M10 3v6.5L4.7 18.4A1.7 1.7 0 0 0 6.2 21h11.6a1.7 1.7 0 0 0 1.5-2.6L14 9.5V3M7.4 15h9.2',
  sound: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11',
  tick: 'M4.5 12.5l5 5 10-11',
  star: 'm12 3 2.7 5.7 6.3.8-4.6 4.3 1.2 6.2-5.6-3-5.6 3 1.2-6.2L3 9.5l6.3-.8z',
  heart: 'M12 20l-7.5-7.3a4.7 4.7 0 0 1 7.5-5.6 4.7 4.7 0 0 1 7.5 5.6z',
  medal: 'M12 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 10 5.5 3M15.5 10l3-7M12 12.5v5',
  calendar: 'M4 6h16v14H4zM4 10.5h16M8 3v5M16 3v5M9 15l2 2 4-4',
  cube: 'M12 3 4 7.5v9l8 4.5 8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  palette: 'M12 21a9 9 0 1 1 9-9c0 3-2.5 3.5-4.5 3.5-2.5 0-3 1.5-2.5 3 .4 1.5-.5 2.5-2 2.5zM7.5 12v.01M10 7.5v.01M15 8v.01',
  print: 'M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z',
  chart: 'M4 4v16h16M7.5 15l4-5 3.5 3 5-7',
  clock: 'M12 22a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 8.5V13l3 2M9.5 1.8h5',
  stop: 'M6.5 6.5h11v11h-11z',
  player: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6',
  add: 'M12 5v14M5 12h14',
  hint: 'M9 18h6M10 21h4M8.5 14.5A6 6 0 1 1 15.5 14.5c-.6.6-.9 1.3-.9 2H9.4c0-.7-.3-1.4-.9-2z',
  map: 'M9 4 3 6.5v13L9 17l6 3 6-2.5v-13L15 7zM9 4v13M15 7v13',
  watch: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 14.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6z',
  forward: 'M6 5v14l9-7zM18 5v14',
  backward: 'M18 5v14l-9-7zM6 5v14',
  close: 'M6 6l12 12M18 6 6 18',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  book: 'M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5V19.5',
  pencil: 'M4 20l1-4.5L16.5 4 20 7.5 8.5 19zM14 6.5 17.5 10',
  again: 'M4 12a8 8 0 1 0 3-6.2M7 2v4h4',
  undo: 'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3',
  redo: 'm15 5 5 5-5 5M20 10H10a6 6 0 0 0 0 12h3',
  straighten: 'M12 3 4 7.5v9L12 21l8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  scramble: 'M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3',
  newCube: 'M4 12a8 8 0 1 0 3-6.2M7 2v4h4',
  help: 'M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 18v.01M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  home: 'M4 11 12 4l8 7M6 9.5V20h12V9.5M10 20v-6h4v6',
  pause: 'M8 5v14M16 5v14',
  play: 'M8 5v14l11-7z',
  back: 'M20 12H5M11 6l-6 6 6 6',
  save: 'M12 4v11M7 10l5 5 5-5M4 20h16',
  open: 'M12 15V4M7 9l5-5 5 5M4 20h16',
  left: 'M20 12H4M10 6l-6 6 6 6',
  right: 'M4 12h16M14 6l6 6-6 6',
  up: 'M12 20V4M6 10l6-6 6 6',
  down: 'M12 4v16M6 14l6 6 6-6',
  rollRight: 'M4 15a8 8 0 1 1 16 0M16.5 12l3.5 3.5 3-4',
  rollLeft: 'M20 15a8 8 0 1 0-16 0M7.5 12 4 15.5l-3-4',
};

export function createIcon(name) {
  const picture = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  picture.setAttribute('viewBox', '0 0 24 24');
  picture.setAttribute('aria-hidden', 'true');
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  line.setAttribute('d', LINES[name] ?? LINES.star);
  picture.append(line);
  return picture;
}

/** Puts an icon and a word on a button. */
export function fillButton(button, icon, text) {
  const label = document.createElement('span');
  label.textContent = text;
  button.type = 'button';
  button.replaceChildren(createIcon(icon), label);
}
