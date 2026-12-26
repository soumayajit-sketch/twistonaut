// Zib, the little robot guide, and the speech bubble.

import { messageList } from '../builder/message-list.js';

const DRAWING = `
<svg class="zib" viewBox="0 0 120 130" role="img" aria-label="Zib the robot">
  <g class="zib-float">
    <path class="zib-line" d="M60 30V17"/>
    <path class="zib-star" d="m60 2 3.5 7 7.7 1.1-5.6 5.4 1.3 7.7L60 19.6l-6.9 3.6 1.3-7.7-5.6-5.4 7.7-1.1z"/>
    <path class="zib-arm" d="M27 88c-9 2-13 9-11 17M93 88c9-1 14-8 15-17"/>
    <rect class="zib-body" x="33" y="78" width="54" height="40" rx="19"/>
    <rect class="zib-body" x="20" y="29" width="80" height="58" rx="28"/>
    <rect class="zib-face" x="29" y="39" width="62" height="38" rx="18"/>
    <g class="zib-eyes"><ellipse cx="47" cy="56" rx="5.5" ry="7"/><ellipse cx="73" cy="56" rx="5.5" ry="7"/></g>
    <path class="zib-smile" d="M54 67c3 3.5 9 3.5 12 0"/>
    <path class="zib-heart" d="M60 108l-7-7a4.3 4.3 0 0 1 7-4.7 4.3 4.3 0 0 1 7 4.7z"/>
  </g>
</svg>`;

/** A random line from one of the message lists. */
export function pickMessage(listName) {
  const list = messageList.lists[listName];
  return list[Math.floor(Math.random() * list.length)];
}

export function drawGuide(box) {
  box.innerHTML = DRAWING;
}

/** Puts Zib in a box with a random line from one of the message lists. */
export function showGuide(box, listName) {
  const bubble = document.createElement('p');
  bubble.className = 'bubble';
  bubble.textContent = pickMessage(listName);
  drawGuide(box);
  box.append(bubble);
}
