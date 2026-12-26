// The cards that open over the screen, such as Help and Pause.

const find = (id) => document.getElementById(id);

export function isCardOpen() {
  return document.querySelector('dialog[open]') !== null;
}

/** Opens a card. The promise gives the answer she chose, or '' if she pressed Escape. */
export function openCard(id) {
  const card = find(id);
  if (card.open) return Promise.resolve('');
  card.returnValue = '';
  card.showModal();
  card.scrollTop = 0; // A long card would open at its first button, far down.
  return new Promise((resolve) => {
    card.addEventListener('close', () => resolve(card.returnValue), { once: true });
  });
}

/** Ask a question with two answers. Gives true only if she chooses `yes`. */
export async function ask({ title, text, yes, no }) {
  find('ask-title').textContent = title;
  find('ask-text').textContent = text;
  find('ask-yes').textContent = yes;
  find('ask-no').textContent = no;
  return (await openCard('ask-card')) === 'yes';
}
