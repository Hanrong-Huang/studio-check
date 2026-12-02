// Every step has what the page needs, and every question can be answered correctly.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { WEEKS } from '../data/index.js';
import { mark, correctResponse, parseNumber } from '../js/check.js';
import { bankMarkdown, bankPath } from '../tools/bank.js';

const questions = (step) => [['question', step.q], ['try again', step.retry]];

test('numbers are read the way students type them', () => {
  assert.equal(parseNumber('1,430 kWh'), 1430);
  assert.equal(parseNumber('82%'), 82);
  assert.equal(parseNumber('32.7°'), 32.7);
  assert.equal(parseNumber(' 36 V'), 36);
  assert.equal(parseNumber('−5'), -5);
  assert.equal(parseNumber('.5'), 0.5);
  assert.equal(parseNumber(''), null);
  assert.equal(parseNumber('about ten'), null);
});

for (const week of WEEKS) {
  test(`studio ${week.n}: steps are complete`, () => {
    const ids = new Set();
    for (const step of week.steps) {
      assert.ok(!ids.has(step.id), `${step.id} is used twice`);
      ids.add(step.id);
      for (const key of ['title', 'can', 'source', 'project', 'right']) assert.ok(step[key], `${step.id} has no ${key}`);
      assert.ok(step.can.startsWith('I can '), `${step.id}: "can" starts with "I can"`);
      assert.ok(step.breakdown.length >= 2, `${step.id} has a breakdown`);
      assert.ok(step.retry.solution.length >= 1, `${step.id} has a worked solution`);
      if (step.system) assert.ok(week.systems, `${step.id} names a system but the week has none`);
    }
  });

  test(`studio ${week.n}: every part is well formed`, () => {
    for (const step of week.steps) {
      for (const [name, q] of questions(step)) {
        const at = `${step.id}, ${name}`;
        assert.ok(q.text, `${at} has no text`);
        for (const part of q.parts) {
          if (part.kind === 'choice') {
            assert.equal(part.options.filter((o) => o.ok).length, 1, `${at}: exactly one right option`);
            for (const o of part.options) if (!o.ok) assert.ok(o.why, `${at}: "${o.t}" has no reason`);
          } else if (part.kind === 'multi') {
            assert.ok(part.options.some((o) => o.ok) && part.options.some((o) => !o.ok), `${at}: some right, some wrong`);
            for (const o of part.options) assert.ok(o.why, `${at}: "${o.t}" has no reason`);
          } else if (part.kind === 'number') {
            for (const [lo, hi] of part.accept) assert.ok(lo <= hi, `${at}: accept range`);
            assert.ok(part.accept.some(([lo, hi]) => part.answer >= lo && part.answer <= hi), `${at}: the stated answer ${part.answer} is accepted`);
            for (const m of part.mistakes) {
              assert.ok(m.why, `${at}: a mistake has no reason`);
              for (const [lo, hi] of part.accept) assert.ok(m.hi < lo || m.lo > hi, `${at}: mistake ${m.lo}..${m.hi} overlaps the answer`);
            }
          } else if (part.kind === 'sort') {
            for (const item of part.items) {
              assert.ok(item.g >= 0 && item.g < part.groups.length, `${at}: "${item.t}" has a group`);
              assert.ok(item.why, `${at}: "${item.t}" has no reason`);
            }
          } else {
            assert.fail(`${at}: unknown kind ${part.kind}`);
          }
        }
      }
    }
  });

  test(`studio ${week.n}: the right answers mark as right, and an empty answer asks again`, () => {
    for (const step of week.steps) {
      for (const [name, q] of questions(step)) {
        const result = mark(q, correctResponse(q));
        assert.ok(result.complete && result.ok, `${step.id}, ${name}: the right answer is marked wrong`);
        const blank = q.parts.map((part) => (part.kind === 'number' ? '' : part.kind === 'multi' ? [] : null));
        if (q.parts.some((part) => part.kind !== 'multi')) assert.equal(mark(q, blank).complete, false, `${step.id}, ${name}: a blank answer was marked`);
      }
    }
  });

  test(`studio ${week.n}: every wrong choice gives its reason`, () => {
    for (const step of week.steps) {
      for (const [name, q] of questions(step)) {
        q.parts.forEach((part, index) => {
          if (part.kind !== 'choice') return;
          part.options.forEach((option, o) => {
            if (option.ok) return;
            const response = correctResponse(q);
            response[index] = o;
            const result = mark(q, response);
            assert.equal(result.ok, false);
            assert.deepEqual(result.notes, [option.why], `${step.id}, ${name}`);
          });
        });
      }
    }
  });

  test(`studio ${week.n}: the bank file is up to date`, () => {
    assert.ok(existsSync(bankPath(week)), 'run `npm run bank`');
    assert.equal(readFileSync(bankPath(week), 'utf8'), bankMarkdown(week), 'run `npm run bank`');
  });
}
