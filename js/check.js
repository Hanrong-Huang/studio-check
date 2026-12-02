// Marks a response against a question. No DOM here, so the tests can run it.
//
// A question is { text, parts }. Each part is one of:
//   choice  { kind, options: [{ t, ok?, why? }], fixed?, numbered?, label? }
//   multi   { kind, options: [{ t, ok, why }] }
//   number  { kind, label?, unit, answer, accept: [[lo, hi]], mistakes: [{ lo, hi, why }] }
//   sort    { kind, groups: [name], items: [{ t, g, why }] }
//
// A response is an array with one entry per part:
//   choice  option index, or null        multi  array of ticked indices
//   number  the text typed               sort   array of group indices, null where unset

const SLACK = 1e-9;

/** "1,430 kWh", "82%", "32.7°" and "−5" all parse; anything else gives null. */
export function parseNumber(text) {
  if (typeof text !== 'string') return null;
  const cleaned = text.replace(/[\s,]/g, '').replace(/[−–]/g, '-');
  const match = cleaned.match(/^[-+]?(\d+\.?\d*|\.\d+)/);
  if (!match) return null;
  const value = Number(match[0]);
  return Number.isFinite(value) ? value : null;
}

const within = (value, [lo, hi]) => value >= lo - SLACK && value <= hi + SLACK;

function markChoice(part, answer) {
  if (answer === null || answer === undefined) return { empty: true };
  const option = part.options[answer];
  return option.ok ? { ok: true } : { ok: false, note: option.why };
}

function markMulti(part, answer) {
  const ticked = new Set(answer || []);
  const wrong = part.options.filter((option, index) => Boolean(option.ok) !== ticked.has(index));
  return wrong.length ? { ok: false, note: wrong.map((o) => o.why).join(' ') } : { ok: true };
}

function markNumber(part, answer) {
  const value = parseNumber(answer);
  if (value === null) return { empty: true };
  if (part.accept.some((range) => within(value, range))) return { ok: true };
  const mistake = (part.mistakes || []).find((m) => within(value, [m.lo, m.hi]));
  return { ok: false, note: mistake ? mistake.why : '' };
}

function markSort(part, answer) {
  const chosen = answer || [];
  if (part.items.some((_, index) => chosen[index] === null || chosen[index] === undefined)) return { empty: true };
  const wrong = part.items.filter((item, index) => chosen[index] !== item.g);
  return wrong.length ? { ok: false, note: wrong.map((item) => item.why).join(' ') } : { ok: true };
}

const MARKERS = { choice: markChoice, multi: markMulti, number: markNumber, sort: markSort };

/**
 * { complete: false, missing: [part index] } when a part has no answer yet,
 * otherwise { complete: true, ok, parts: [{ ok, note }], notes: [text] }.
 */
export function mark(question, response) {
  const parts = question.parts.map((part, index) => MARKERS[part.kind](part, response[index]));
  const missing = parts.flatMap((part, index) => (part.empty ? [index] : []));
  if (missing.length) return { complete: false, missing };
  return {
    complete: true,
    ok: parts.every((part) => part.ok),
    parts,
    notes: parts.filter((part) => !part.ok && part.note).map((part) => part.note),
  };
}

/** The response that marks as correct, used by the tests and by the worked solution. */
export function correctResponse(question) {
  return question.parts.map((part) => {
    if (part.kind === 'choice') return part.options.findIndex((o) => o.ok);
    if (part.kind === 'multi') return part.options.flatMap((o, i) => (o.ok ? [i] : []));
    if (part.kind === 'number') return String(part.answer);
    return part.items.map((item) => item.g);
  });
}
