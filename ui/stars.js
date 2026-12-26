// A row of three stars. Empty stars are only outlines, and the words are there
// for anyone using a screen reader.

const STAR = 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z';

export function createStars(count) {
  const row = document.createElement('span');
  row.className = 'stars';
  row.setAttribute('role', 'img');
  row.setAttribute('aria-label', `${count} of 3 stars`);
  row.innerHTML = [1, 2, 3].map((number) =>
    `<svg viewBox="0 0 24 24" class="${number <= count ? 'on' : ''}"><path d="${STAR}"/></svg>`).join('');
  return row;
}
