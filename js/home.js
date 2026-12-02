// The front page: one line per studio, with the ticks kept in this browser.

import { WEEKS } from '../data/index.js';
import { loadState } from './store.js';

const list = document.querySelector('.studios');

for (const week of WEEKS) {
  const { results } = loadState(week);
  const ticked = week.steps.filter((step) => results[step.id] === 'ticked').length;
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.href = `/${week.n}/`;
  link.innerHTML = `<span class="name">Studio ${week.n}</span> <span class="topic">${week.title}</span>`;
  item.append(link);
  if (ticked) {
    const progress = document.createElement('span');
    progress.className = 'progress';
    progress.textContent = ticked === week.steps.length ? 'All ticked' : `${ticked} of ${week.steps.length} ticked`;
    item.append(progress);
  }
  list.append(item);
}
