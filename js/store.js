// Ticks are kept in this browser only. Nothing is sent anywhere.
// Storage can be missing or blocked (private windows), so every call is guarded and the page works without it.

const key = (week) => `studio-check:${week.n}`;

/**
 * { results: { stepId: 'ticked' | 'revisit' }, tasks: { index: true } }
 * Both are emptied when the week's content version changes.
 */
export function loadState(week) {
  const empty = { results: {}, tasks: {} };
  try {
    const saved = JSON.parse(localStorage.getItem(key(week)) || 'null');
    if (!saved || saved.version !== week.version) return empty;
    const known = new Set(week.steps.map((step) => step.id));
    const results = Object.fromEntries(Object.entries(saved.results || {}).filter(([id, state]) => known.has(id) && (state === 'ticked' || state === 'revisit')));
    const count = (week.tasks || []).length;
    const tasks = Object.fromEntries(Object.entries(saved.tasks || {}).filter(([index, done]) => done === true && Number(index) < count));
    return { results, tasks };
  } catch {
    return empty;
  }
}

export function saveState(week, state) {
  try {
    localStorage.setItem(key(week), JSON.stringify({ version: week.version, results: state.results, tasks: state.tasks }));
  } catch {
    // Not saved: the ticks last until the page is closed.
  }
}
