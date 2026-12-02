// Short ways to write the parts of a question. See js/check.js for the shapes.

/** One answer out of several. Options are shuffled on the page unless `fixed`. */
export const choice = (options, extra = {}) => ({ kind: 'choice', options, ...extra });

/** Tick every option that applies. */
export const multi = (options) => ({ kind: 'multi', options });

/**
 * A typed number. `accept` is one range or several: [lo, hi] or [[lo, hi], [lo, hi]].
 * `answer` sets the precision the page asks for: 32.7 is one decimal place, 16 is none.
 * Write it as a string to keep a trailing zero: '36.0'.
 */
export const number = (answer, unit, accept, mistakes = [], label = '') => ({
  kind: 'number',
  answer: Number(answer),
  dp: (String(answer).split('.')[1] || '').length,
  unit,
  label,
  accept: Array.isArray(accept[0]) ? accept : [accept],
  mistakes,
});

/** A wrong value the page recognises: within `pm` of `value`. */
export const near = (value, pm, why) => ({ lo: value - pm, hi: value + pm, why });

/** Put each item under one of the groups. */
export const sort = (groups, items) => ({ kind: 'sort', groups, items });

export const right = (t) => ({ t, ok: true });
export const wrong = (t, why) => ({ t, why });
