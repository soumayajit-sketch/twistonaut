// A small line chart. Each point is one real game. Where she rested for some
// days the line has a gap, because we know nothing about those days.

import { make, makeSvg } from './make.js';

const HEIGHT = 150;
const EDGE = { left: 46, right: 14, top: 14, bottom: 24 };
const MOST_DOTS = 30; // With more games, only the line is drawn.
const MOST_REST_LABELS = 2;
const STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
const TIME_STEPS = [5, 10, 15, 30, 60, 120, 300, 600, 1200, 3600].map((seconds) => seconds * 1000);

/**
 * `points` are { value, when }, oldest first. A value of null leaves a hole.
 * `rests` are { before, days }: she rested before that point.
 */
export function createLineChart({ title, points, rests, format, isTime = false }) {
  const figure = make('figure', 'chart');
  const read = make('span', 'chart-read');
  const last = points.findLast(({ value }) => value !== null);
  const rest = last ? `latest: ${format(last.value)}` : '';
  read.textContent = rest;
  figure.append(make('figcaption', '', make('b', '', title), read));
  const draw = () => {
    figure.querySelector('svg')?.remove();
    const width = Math.max(220, figure.clientWidth);
    figure.append(drawChart({ title, points, rests, format, isTime, width, onRead: (text) => { read.textContent = text ?? rest; } }));
  };
  // The size is known only once the chart is on the page.
  new ResizeObserver(draw).observe(figure);
  return figure;
}

function drawChart({ title, points, rests, format, isTime, width, onRead }) {
  const highest = Math.max(1, ...points.map(({ value }) => value ?? 0));
  const step = (isTime ? TIME_STEPS : STEPS).find((each) => highest / each <= 3) ?? highest;
  const top = Math.ceil(highest / step) * step;
  const x = (i) => EDGE.left + (points.length === 1 ? 0.5 : i / (points.length - 1)) * (width - EDGE.left - EDGE.right);
  const y = (value) => EDGE.top + (1 - value / top) * (HEIGHT - EDGE.top - EDGE.bottom);
  const chart = makeSvg('svg', { viewBox: `0 0 ${width} ${HEIGHT}`, width, height: HEIGHT, tabindex: 0, role: 'img' });
  chart.setAttribute('aria-label', `${title}: ${points.map(({ value }) => (value === null ? 'not timed' : format(value))).join(', ')}`);

  for (let value = 0; value <= top; value += step) {
    chart.append(makeSvg('line', { class: 'grid', x1: EDGE.left, x2: width - EDGE.right, y1: y(value), y2: y(value) }),
      makeSvg('text', { x: EDGE.left - 8, y: y(value) + 4, 'text-anchor': 'end' }, format(value)));
  }
  drawRests(chart, { rests, x });
  for (const line of findLines(points, rests)) {
    const path = line.map((i, n) => `${n ? 'L' : 'M'}${x(i).toFixed(1)} ${y(points[i].value).toFixed(1)}`).join('');
    chart.append(makeSvg('path', { class: 'line', d: path }));
    if (points.length <= MOST_DOTS || line.length === 1) {
      chart.append(...line.map((i) => makeSvg('circle', { class: 'dot', cx: x(i), cy: y(points[i].value), r: 4 })));
    }
  }
  const [first, final] = [points[0], points.at(-1)];
  chart.append(makeSvg('text', { x: EDGE.left, y: HEIGHT - 6 }, points.length > 1 ? first.when : ''),
    makeSvg('text', { x: points.length > 1 ? width - EDGE.right : x(0), y: HEIGHT - 6, 'text-anchor': points.length > 1 ? 'end' : 'middle' }, final.when));
  addPointer(chart, { points, x, y, width, format, onRead });
  return chart;
}

/** Split the points where a value is missing or she rested. */
function findLines(points, rests) {
  const lines = [[]];
  points.forEach(({ value }, i) => {
    if (value === null || rests.some(({ before }) => before === i)) lines.push([]);
    if (value !== null) lines.at(-1).push(i);
  });
  return lines.filter((line) => line.length > 0);
}

function drawRests(chart, { rests, x }) {
  const longest = [...rests].sort((a, b) => b.days - a.days).slice(0, MOST_REST_LABELS);
  for (const { before, days } of rests) {
    const middle = (x(before - 1) + x(before)) / 2;
    const isLabelled = longest.some((rest) => rest.before === before) && x(before) - x(before - 1) > 46;
    if (isLabelled) chart.append(makeSvg('text', { class: 'rest', x: middle, y: HEIGHT - EDGE.bottom - 6, 'text-anchor': 'middle' }, `${days} days`));
  }
}

/** The pointer, a finger or the arrow keys pick the nearest game, and its number is shown at the top. */
function addPointer(chart, { points, x, y, width, format, onRead }) {
  const hair = makeSvg('line', { class: 'hair', y1: EDGE.top, y2: HEIGHT - EDGE.bottom });
  const ring = makeSvg('circle', { class: 'dot chosen', r: 6 });
  let chosen = null;
  const choose = (i) => {
    chosen = i;
    if (i === null) { hair.remove(); ring.remove(); onRead(null); return; }
    const { value, when } = points[i];
    hair.setAttribute('x1', x(i));
    hair.setAttribute('x2', x(i));
    chart.append(hair);
    ring.remove();
    if (value !== null) {
      ring.setAttribute('cx', x(i));
      ring.setAttribute('cy', y(value));
      chart.append(ring);
    }
    onRead(`${when}: ${value === null ? 'not timed' : format(value)}`);
  };
  chart.addEventListener('pointermove', (event) => {
    const { left } = chart.getBoundingClientRect();
    const share = (event.clientX - left - EDGE.left) / (width - EDGE.left - EDGE.right);
    choose(Math.min(points.length - 1, Math.max(0, Math.round(share * (points.length - 1)))));
  });
  chart.addEventListener('pointerleave', () => choose(null));
  chart.addEventListener('blur', () => choose(null));
  chart.addEventListener('keydown', (event) => {
    const change = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!change) return;
    event.preventDefault();
    choose(Math.min(points.length - 1, Math.max(0, (chosen ?? points.length) + change)));
  });
}
