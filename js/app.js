// One studio's self-check: the string of steps, one step at a time, and the checklist at the end.
// A step teaches first and asks second: the method as a worked example, then "your turn" with other numbers.
// Two attempts at the question; after the second miss the worked solution is shown and the step is marked to revisit.

import { mark } from './check.js';
import { loadState, saveState } from './store.js';

const n = Number(document.body.dataset.week);
const week = (await import(`../data/week-${String(n).padStart(2, '0')}.js`)).default;
const steps = week.steps;
const state = loadState(week);
const results = state.results;

const main = document.querySelector('main');
const stringNav = document.querySelector('.string');

/* ---------- small DOM helpers ---------- */

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === false || value === null || value === undefined) continue;
    if (key === 'html') node.innerHTML = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.filter(Boolean));
  return node;
}

const TICK = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5 9.5 18 20 6.5"/></svg>';

function shuffled(count) {
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

function reveal(node) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  node.focus({ preventScroll: true });
  node.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
}

const lead = (word, html) => `<span class="lead">${word}</span> ${html}`;

/* ---------- where the student is ---------- */

const firstOpen = () => {
  const first = steps.findIndex((step) => !results[step.id]);
  return first === -1 ? steps.length : first;
};
const ticked = () => steps.filter((step) => results[step.id] === 'ticked').length;

// Any step can be opened at any time. With no step named, the page opens on the first one not yet done.
function route() {
  const hash = location.hash.slice(1);
  if (hash === 'checklist') return 'checklist';
  const index = Number(hash) - 1;
  if (Number.isInteger(index) && index >= 0 && index < steps.length) return index;
  return firstOpen() === steps.length ? 'checklist' : firstOpen();
}

function go(target) {
  const hash = target === 'checklist' ? '#checklist' : `#${target + 1}`;
  if (location.hash === hash) render();
  else location.hash = hash;
}

function setResult(step, result) {
  if (results[step.id] === 'ticked') return; // a tick is never taken away
  results[step.id] = result;
  saveState(week, state);
  drawString(steps.indexOf(step));
}

/* ---------- the string of steps ---------- */

const STATE_WORDS = { ticked: 'ticked', revisit: 'to revisit' };

function drawString(current) {
  const items = steps.map((step, index) => {
    const status = results[step.id] || 'todo';
    const label = `Step ${index + 1}: ${step.title.replace(/<[^>]+>/g, '')}${STATE_WORDS[status] ? `, ${STATE_WORDS[status]}` : ''}`;
    const props = { class: 'cell', href: `#${index + 1}`, 'data-state': status, 'aria-label': label, html: status === 'ticked' ? TICK : '' };
    if (index === current) props['aria-current'] = 'step';
    return el('li', {}, el('a', props));
  });
  const link = el('a', { href: '#checklist', class: 'to-checklist', text: 'Checklist' });
  if (current === 'checklist') link.setAttribute('aria-current', 'page');
  stringNav.replaceChildren(el('ol', { style: `--count: ${steps.length}` }, ...items), link);
}

/* ---------- shared pieces ---------- */

function systemData(name) {
  if (!week.systems || !name) return null;
  const column = name === 'A' ? 1 : 2;
  const body = el('tbody');
  for (const group of week.systems.groups) {
    body.append(el('tr', { class: 'group' }, el('th', { colspan: '2', scope: 'colgroup', text: group.name })));
    for (const row of group.rows) {
      const value = row[column] === 'the same' ? row[1] : row[column];
      body.append(el('tr', {}, el('th', { scope: 'row', html: row[0] }), el('td', { html: value })));
    }
  }
  return el('details', { class: 'data' }, el('summary', { text: `System ${name} data` }), el('table', {}, body));
}

const carriedLine = (text) => (text ? el('p', { class: 'carried', html: lead('From earlier', text) }) : null);
const working = (lines) => el('ol', { class: 'working' }, ...lines.map((line) => el('li', { html: line })));

/** The parts of a worked example whose answer the working does not already spell out. */
function exampleAnswers(q) {
  return q.parts.flatMap((part) => {
    if (part.kind === 'number') return [];
    if (part.kind === 'sort') {
      return [el('ul', { class: 'pairs' }, ...part.items.map((item) => el('li', { html: `${item.t}: <strong>${part.groups[item.g]}</strong>` })))];
    }
    if (part.kind === 'multi') {
      return [el('ul', { class: 'pairs' }, ...part.options.filter((o) => o.ok).map((o) => el('li', { html: o.t })))];
    }
    if (part.numbered) {
      const wrongLine = part.options.findIndex((o) => o.ok);
      return [
        el('ol', { class: 'working given' }, ...part.options.map((o) => el('li', { html: o.t }))),
        el('p', { html: `<strong class="wrong">Line ${wrongLine + 1} is wrong.</strong> The working should be:` }),
      ];
    }
    return [el('p', { html: lead('Answer', part.options.find((o) => o.ok).t) })];
  });
}

/* ---------- a question ---------- */

let serial = 0;

function partControl(part, index, formId) {
  const name = `${formId}-p${index}`;

  if (part.kind === 'number') {
    const input = el('input', { id: name, name, type: 'text', inputmode: 'decimal', autocomplete: 'off', enterkeyhint: 'done', size: '8' });
    const places = part.dp ? `, to ${part.dp} decimal place${part.dp > 1 ? 's' : ''}` : '';
    const label = el('label', { for: name, html: `${part.label || 'Your answer'}${places}`, class: part.label || places ? null : 'visually-hidden' });
    const unit = part.unit ? el('span', { class: 'unit', html: part.unit }) : null;
    return {
      node: el('div', { class: 'field' }, label, el('span', { class: 'entry' }, input, unit)),
      read: () => input.value,
      focus: () => input.focus(),
      mark: (ok) => { input.dataset.state = ok ? 'right' : 'wrong'; },
      clear: () => { delete input.dataset.state; },
    };
  }

  if (part.kind === 'sort') {
    const selects = part.items.map((item, i) => {
      const id = `${name}-${i}`;
      const select = el('select', { id, name: id }, el('option', { value: '', text: 'Choose a step' }), ...part.groups.map((group, g) => el('option', { value: String(g), text: group })));
      return { item, select, row: el('li', {}, el('label', { for: id, html: item.t }), select) };
    });
    return {
      node: el('ol', { class: 'sort' }, ...selects.map((s) => s.row)),
      read: () => selects.map((s) => (s.select.value === '' ? null : Number(s.select.value))),
      focus: () => (selects.find((s) => s.select.value === '') || selects[0]).select.focus(),
      mark: () => selects.forEach((s) => { s.select.dataset.state = Number(s.select.value) === s.item.g ? 'right' : 'wrong'; }),
      clear: () => selects.forEach((s) => { delete s.select.dataset.state; }),
    };
  }

  // choice and multi
  const type = part.kind === 'multi' ? 'checkbox' : 'radio';
  const order = part.fixed || part.kind === 'multi' ? part.options.map((_, i) => i) : shuffled(part.options.length);
  const inputs = order.map((optionIndex, position) => {
    const id = `${name}-${optionIndex}`;
    const input = el('input', { id, name, type, value: String(optionIndex) });
    const text = part.numbered ? `${position + 1}. ${part.options[optionIndex].t}` : part.options[optionIndex].t;
    return { optionIndex, input, row: el('div', { class: 'option' }, input, el('label', { for: id, html: text })) };
  });
  const legend = el('legend', { html: part.label || 'Options', class: part.label ? null : 'visually-hidden' });
  return {
    node: el('fieldset', { class: 'options' }, legend, ...inputs.map((i) => i.row)),
    read: () => {
      const chosen = inputs.filter((i) => i.input.checked).map((i) => i.optionIndex);
      return part.kind === 'multi' ? chosen : (chosen.length ? chosen[0] : null);
    },
    focus: () => inputs[0].input.focus(),
    mark: () => inputs.forEach((i) => {
      const correct = Boolean(part.options[i.optionIndex].ok);
      if (part.kind === 'multi') i.row.dataset.state = i.input.checked === correct ? 'right' : 'wrong';
      else if (i.input.checked) i.row.dataset.state = correct ? 'right' : 'wrong';
    }),
    clear: () => inputs.forEach((i) => { delete i.row.dataset.state; }),
  };
}

/**
 * Draws a question. The student has two attempts: after the first miss the form stays open
 * with the reason shown. onDone({ ok, unsure, notes }) is called once, when the question is settled.
 */
function question(q, { system, carried, onDone }) {
  serial += 1;
  const formId = `q${serial}`;
  const controls = q.parts.map((part, index) => partControl(part, index, formId));
  const status = el('p', { class: 'status', role: 'status' });
  const note = el('p', { class: 'feedback', tabindex: '-1', hidden: true });
  const check = el('button', { type: 'submit', class: 'primary', text: 'Check' });
  const unsure = el('button', { type: 'button', class: 'quiet', text: 'Show me the solution' });
  const actions = el('p', { class: 'actions' }, check, unsure);
  let attempts = 0;

  const form = el('form', { class: 'question', novalidate: true },
    systemData(system),
    carriedLine(carried),
    el('p', { class: 'ask', html: q.text }),
    ...controls.map((c) => c.node),
    status,
    note,
    actions,
  );

  const settle = (outcome) => {
    form.querySelectorAll('input, select').forEach((control) => { control.disabled = true; });
    actions.remove();
    status.remove();
    onDone(outcome);
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const result = mark(q, controls.map((c) => c.read()));
    if (!result.complete) {
      status.textContent = q.parts.length > 1 ? 'Answer every part, then check.' : 'Give an answer, then check.';
      controls[result.missing[0]].focus();
      return;
    }
    attempts += 1;
    controls.forEach((c, index) => c.mark(result.parts[index].ok));
    if (result.ok) {
      note.hidden = true;
      settle({ ok: true, notes: [] });
      return;
    }
    if (attempts >= 2) {
      note.hidden = true;
      settle({ ok: false, notes: result.notes });
      return;
    }
    note.innerHTML = `<strong class="wrong">Not yet.</strong> ${result.notes.join(' ')} <span class="again">Have another go.</span>`;
    note.hidden = false;
    reveal(note);
  });
  form.addEventListener('input', () => {
    status.textContent = '';
    controls.forEach((c) => c.clear());
  });
  unsure.addEventListener('click', () => { note.hidden = true; settle({ ok: false, unsure: true, notes: [] }); });

  return form;
}

/* ---------- a step ---------- */

function renderStep(index) {
  const step = steps[index];
  const last = index === steps.length - 1;
  const heading = el('h2', { tabindex: '-1', html: `<span class="num">${index + 1}</span> ${step.title}` });

  const method = [
    el('h3', { text: 'The method' }),
    systemData(step.system),
    carriedLine(step.carried),
    el('p', { class: 'ask', html: step.q.example || step.q.text }),
    ...exampleAnswers(step.q),
    working(step.breakdown),
    el('p', { class: 'takeaway', html: step.right }),
    el('div', { class: 'where' },
      el('p', { class: 'project', html: lead('In your project', step.project) }),
      el('p', { class: 'source', html: lead('Slides', step.source) }),
    ),
  ];

  const section = el('section', { class: 'step' },
    heading,
    ...method,
    el('h3', { text: 'Your turn' }),
  );

  const finish = (result) => {
    setResult(step, result);
    const next = el('button', { type: 'button', class: 'primary', text: last ? 'See the checklist' : 'Next step', onclick: () => go(last ? 'checklist' : index + 1) });
    section.append(el('p', { class: 'actions' }, next));
  };

  section.append(question(step.retry, {
    system: step.retry.system,
    carried: step.retry.carried,
    onDone: ({ ok, unsure, notes }) => {
      if (ok) {
        const note = el('p', { class: 'feedback', tabindex: '-1', html: `<strong class="right">Correct.</strong> ${step.retry.right || ''}` });
        section.append(note);
        finish('ticked');
        reveal(note);
        return;
      }
      const note = unsure ? null : el('p', { class: 'feedback', tabindex: '-1', html: `<strong class="wrong">Not yet.</strong> ${notes.join(' ')}` });
      const solved = el('h3', { tabindex: '-1', text: 'Worked solution' });
      section.append(note, solved, working(step.retry.solution),
        el('p', { class: 'revisit', html: '<strong class="warn">To revisit.</strong> This step stays open on your checklist. Read the method again, then come back to it.' }));
      finish('revisit');
      reveal(note || solved);
    },
  }));

  main.replaceChildren(section);
  return heading;
}

/* ---------- the checklist ---------- */

function renderChecklist() {
  const done = ticked();
  const heading = el('h2', { tabindex: '-1', text: 'Checklist' });
  const summary = done === steps.length ? `All ${steps.length} ticked.` : `${done} of ${steps.length} ticked.`;

  const rows = steps.map((step, index) => {
    const status = results[step.id] || 'todo';
    const box = el('span', { class: 'mark', 'data-state': status, html: status === 'ticked' ? TICK : '' });
    const words = { ticked: null, revisit: 'Go through it again', todo: 'Open' }[status];
    const link = words ? el('a', { href: `#${index + 1}`, text: words }) : null;
    const spoken = el('span', { class: 'visually-hidden', text: status === 'ticked' ? 'Ticked: ' : status === 'revisit' ? 'To revisit: ' : 'Not done: ' });
    return el('li', { 'data-state': status }, box, el('span', { class: 'can' }, spoken, el('span', { html: step.can.replace(/^I can /, '') }), link ? ' ' : null, link));
  });

  const tasks = (week.tasks || []).map((task, index) => {
    const id = `task-${index}`;
    const input = el('input', { type: 'checkbox', id });
    input.checked = Boolean(state.tasks[index]);
    input.addEventListener('change', () => {
      if (input.checked) state.tasks[index] = true; else delete state.tasks[index];
      saveState(week, state);
    });
    return el('div', { class: 'option' }, input, el('label', { for: id, html: task }));
  });

  const methods = steps.flatMap((step, index) => [
    el('h4', { html: `${index + 1}. ${step.title}` }),
    working(step.breakdown),
  ]);

  const clear = el('button', { type: 'button', class: 'quiet', text: 'Clear my ticks and start again', onclick: () => {
    if (!confirm('Clear every tick for this studio?')) return;
    for (const key of Object.keys(results)) delete results[key];
    for (const key of Object.keys(state.tasks)) delete state.tasks[key];
    saveState(week, state);
    go(0);
  } });
  const print = el('button', { type: 'button', class: 'quiet', text: 'Print or save as PDF', onclick: () => window.print() });

  const section = el('section', { class: 'checklist' },
    heading,
    el('p', { class: 'summary', text: summary }),
    el('p', { class: 'cans-lead', text: 'I can:' }),
    el('ul', { class: 'cans' }, ...rows),
    tasks.length ? el('h3', { text: 'Your project tasks this week' }) : null,
    tasks.length ? el('fieldset', { class: 'options tasks' }, el('legend', { class: 'visually-hidden', text: 'Project tasks' }), ...tasks) : null,
    el('h3', { text: 'The methods of this studio' }),
    el('p', { class: 'actions' }, print),
    el('div', { class: 'methods' }, ...methods),
    Object.keys(results).length || Object.keys(state.tasks).length ? el('p', { class: 'actions' }, clear) : null,
  );
  main.replaceChildren(section);
  return heading;
}

/* ---------- start ---------- */

let first = true;

function render() {
  const where = route();
  const hash = where === 'checklist' ? '#checklist' : `#${where + 1}`;
  if (location.hash && location.hash !== hash) history.replaceState(null, '', hash);
  drawString(where);
  const heading = where === 'checklist' ? renderChecklist() : renderStep(where);
  if (!first) {
    heading.focus({ preventScroll: true });
    scrollTo({ top: 0 });
  }
  first = false;
}

addEventListener('hashchange', render);
render();
