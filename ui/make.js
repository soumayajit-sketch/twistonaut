// Small helpers for building parts of a page. Text always goes in as plain
// text, so a player's name can never turn into something else.

import { fillButton } from './icons.js';

/** make('p', 'quiet', 'Hello') is <p class="quiet">Hello</p>. Children can be text or other parts. */
export function make(tag, className = '', ...children) {
  const part = document.createElement(tag);
  if (className) part.className = className;
  part.append(...children.filter((child) => child !== null && child !== undefined));
  return part;
}

export function makeButton({ icon, text, onClick, isMain = false }) {
  const button = document.createElement('button');
  if (icon) fillButton(button, icon, text);
  else button.textContent = text;
  button.type = 'button';
  button.classList.toggle('main', isMain);
  button.addEventListener('click', onClick);
  return button;
}

/** A picture part for charts and small drawings. */
export function makeSvg(tag, attributes = {}, ...children) {
  const part = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) part.setAttribute(name, value);
  part.append(...children);
  return part;
}
