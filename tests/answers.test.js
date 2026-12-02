// The answers and the recognised mistakes, worked out again from the givens.
// A number in a data file that does not match its formula here fails the test.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import week1 from '../data/week-01.js';
import week2, { SYSTEMS } from '../data/week-02.js';
import { mark } from '../js/check.js';

const step = (week, id) => week.steps.find((s) => s.id === id);
const numbers = (q) => q.parts.filter((p) => p.kind === 'number');

/** The value is accepted as the answer of the nth number part. */
function accepts(q, value, nth = 0, label = '') {
  const part = numbers(q)[nth];
  assert.ok(part.accept.some(([lo, hi]) => value >= lo - 1e-9 && value <= hi + 1e-9), `${label}: ${value} is not accepted (${JSON.stringify(part.accept)})`);
  const rounded = Number(value.toFixed(part.dp));
  assert.ok(part.accept.some(([lo, hi]) => rounded >= lo - 1e-9 && rounded <= hi + 1e-9), `${label}: ${rounded}, the answer to ${part.dp} decimal places, is not accepted`);
  assert.equal(Number(part.answer.toFixed(part.dp)), rounded, `${label}: the stated answer is not the value to ${part.dp} decimal places`);
  assert.ok(Math.abs(part.answer - value) <= Math.max(0.051, Math.abs(value) * 0.004), `${label}: stated answer ${part.answer} is not ${value}`);
}

/** The value is a recognised mistake of the nth number part. */
function recognises(q, value, nth = 0, label = '') {
  const part = numbers(q)[nth];
  assert.ok(part.mistakes.some((m) => value >= m.lo - 1e-9 && value <= m.hi + 1e-9), `${label}: mistake ${value} is not recognised`);
}

const altitude = (latitude, declination) => {
  const gamma = 90 - latitude + declination;
  return gamma > 90 ? 180 - gamma : gamma;
};

test('studio 1: sun altitude', () => {
  const s = step(week1, 'sun-altitude');
  accepts(s.q, altitude(-33.9, 23.45), 0, 'Sydney, June');
  recognises(s.q, 90 + 33.9 + 23.45, 0, 'not converted');
  recognises(s.q, altitude(-33.9, 0), 0, 'equinox');
  recognises(s.q, altitude(-33.9, -23.45), 0, 'December');
  accepts(s.retry, altitude(-27.5, -23.45), 0, 'Brisbane, December');
  recognises(s.retry, 90 + 27.5 - 23.45, 0, 'not converted');
  recognises(s.retry, altitude(-27.5, 23.45), 0, 'June value');
  recognises(s.retry, altitude(-27.5, 0), 0, 'no declination');
});

test('studio 1: irradiation, series and parallel', () => {
  accepts(step(week1, 'irradiation').retry, 0.6 * 5, 0, 'irradiation');
  const s = step(week1, 'series-parallel').retry;
  accepts(s, 8 * 41.0, 0, 'string voltage');
  accepts(s, 3 * 13.0, 1, 'array current');
  recognises(s, 24 * 41.0, 0, 'all in series');
  recognises(s, 8 * 13.0, 1, 'all in parallel');
});

test('studio 1: performance ratio, specific yield, capacity factor', () => {
  const pr = step(week1, 'performance-ratio');
  const ideal = 100 * 4.8 * 365;
  accepts(pr.q, 143000 / ideal, 0, 'PR');
  recognises(pr.q, ideal / 143000, 0, 'inverted');
  recognises(pr.q, 143000 / (100 * 8760), 0, 'capacity factor');
  recognises(pr.q, 143000 / 100, 0, 'specific yield');
  recognises(pr.q, 143000 / (100 * 4.8), 0, 'no 365');
  accepts(pr.retry, 365000 / (250 * 5.0 * 365), 0, 'PR, try again');

  const sy = step(week1, 'yield-metrics');
  accepts(sy.q, 143000 / 100, 0, 'SY');
  accepts(sy.q, (143000 / (100 * 8760)) * 100, 1, 'CF');
  recognises(sy.q, ideal / 100, 0, 'ideal SY');
  recognises(sy.q, (ideal / (100 * 8760)) * 100, 1, 'ideal CF');
  recognises(sy.q, (143000 / ideal) * 100, 1, 'PR as CF');
  accepts(sy.retry, 5.0 * 365 * 0.80, 0, 'SY, try again');
  accepts(sy.retry, ((5.0 * 365 * 0.80) / 8760) * 100, 1, 'CF, try again');
  recognises(sy.retry, 5.0 * 365, 0, 'PR left out');
});

test('studio 1: limiting criterion and load scaling', () => {
  accepts(step(week1, 'limiting-criterion').retry, Math.min(90, 140, 110), 0, 'smallest limit');
  const s = step(week1, 'load-scaling');
  accepts(s.q, (240 * 6000) / 960000, 0, 'scale factor');
  recognises(s.q, 960000 / (240 * 6000), 0, 'inverted');
  recognises(s.q, 960000 / 6000, 0, 'present intensity');
  accepts(s.retry, (240 * 4500) / 1350000, 0, 'scale factor, try again');
  recognises(s.retry, 1350000 / 4500, 0, 'present intensity');
});

/** Everything steps 1 to 7 of Studio 2 need, from one system's data. */
function sizing(s) {
  const at = (v, gamma, tCell) => v * (1 + (gamma / 100) * (tCell - 25));
  const tHot = s.tMax + s.tRise;
  const vmpHot = at(s.vmp, s.gPmp, tHot);
  const vmpAtInverter = vmpHot * (1 - s.drop / 100);
  const vocCold = at(s.voc, s.gVoc, s.tMin);
  const vmpCold = at(s.vmp, s.gPmp, s.tMin);
  const iString = 1.25 * s.isc;
  return {
    tHot, vmpHot, vocCold,
    minModules: Math.ceil((1.1 * s.mpptMin) / vmpAtInverter),
    minModulesNoMargin: Math.ceil(s.mpptMin / vmpHot),
    byVoc: Math.floor((0.95 * s.vdcMax) / vocCold),
    byVmp: Math.floor((0.95 * s.mpptMax) / vmpCold),
    strings: Math.floor(s.iMax / iString),
    ratio: (s.modules * s.strings * s.pmp) / (s.pAc * 1000),
    vmpWithVocCoefficient: at(s.vmp, s.gVoc, tHot),
    vmpAtAirTemperature: at(s.vmp, s.gPmp, s.tMax),
    vmpSignReversed: s.vmp * (1 - (s.gPmp / 100) * (tHot - 25)),
    vocSignReversed: s.voc * (1 - (s.gVoc / 100) * (s.tMin - 25)),
    vocWithDrop: vocCold * (1 - s.drop / 100),
  };
}

test('studio 2: string sizing on System A and System B', () => {
  for (const [name, which] of [['A', 'q'], ['B', 'retry']]) {
    const d = sizing(SYSTEMS[name]);
    const q = (id) => step(week2, id)[which];

    if (which === 'retry') {
      accepts(q('cell-temperatures'), d.tHot, 0, `${name} hot cells`);
      accepts(q('cell-temperatures'), SYSTEMS[name].tMin, 1, `${name} cold cells`);
    }
    accepts(q('vmp-min'), d.vmpHot, 0, `${name} Vmp hot`);
    recognises(q('vmp-min'), d.vmpWithVocCoefficient, 0, `${name} Voc coefficient`);
    recognises(q('vmp-min'), d.vmpAtAirTemperature, 0, `${name} air temperature`);
    recognises(q('vmp-min'), d.vmpSignReversed, 0, `${name} sign`);

    accepts(q('min-modules'), d.minModules, 0, `${name} minimum modules`);
    recognises(q('min-modules'), d.minModules - 1, 0, `${name} one too few`);

    accepts(q('voc-max'), d.vocCold, 0, `${name} Voc cold`);
    recognises(q('voc-max'), SYSTEMS[name].voc, 0, `${name} STC value`);
    recognises(q('voc-max'), d.vocSignReversed, 0, `${name} sign`);
    recognises(q('voc-max'), d.vocWithDrop, 0, `${name} cable drop`);

    accepts(q('max-modules'), Math.min(d.byVoc, d.byVmp), 0, `${name} maximum modules`);
    recognises(q('max-modules'), Math.max(d.byVoc, d.byVmp), 0, `${name} the looser limit`);

    accepts(q('parallel-strings'), d.strings, 0, `${name} strings`);
    accepts(q('dc-ac-ratio'), d.ratio, 0, `${name} DC to AC ratio`);
    recognises(q('dc-ac-ratio'), 1 / d.ratio, 0, `${name} inverted ratio`);

    const verdict = q('dc-ac-ratio').parts.find((p) => p.kind === 'choice');
    assert.equal(verdict.options.find((o) => o.ok).t, d.ratio <= 1.33 ? 'Within the limit' : 'Over the limit', `${name} verdict`);
  }
  assert.ok(sizing(SYSTEMS.A).byVmp < sizing(SYSTEMS.A).byVoc, 'System A is decided by the MPPT window');
  assert.ok(sizing(SYSTEMS.B).byVoc < sizing(SYSTEMS.B).byVmp, 'System B is decided by the maximum input voltage');
  assert.ok(SYSTEMS.A.modules >= sizing(SYSTEMS.A).minModules && SYSTEMS.A.modules <= sizing(SYSTEMS.A).byVmp, 'System A string length is in range');
});

test('studio 2: the line a colleague got wrong is the missing margin', () => {
  const s = step(week2, 'min-modules').q;
  const lines = s.parts[0];
  assert.equal(lines.options.findIndex((o) => o.ok), 2);
  assert.equal(sizing(SYSTEMS.A).minModulesNoMargin, 6, 'without the margin and the drop the answer is 6');
  const response = [2, '6'];
  assert.equal(mark(s, response).ok, false);
});

test('studio 2: cable capacity and voltage drop', () => {
  const ccc = step(week2, 'cable-ccc');
  accepts(ccc.q, 50 / 0.7, 0, 'capacity');
  recognises(ccc.q, 50 * 0.7, 0, 'multiplied');
  recognises(ccc.q, 50 * 1.25, 0, '1.25 factor');
  accepts(ccc.retry, 32 / 0.8, 0, 'capacity, try again');
  recognises(ccc.retry, 32 * 0.8, 0, 'multiplied');

  const drop = (csa) => (2 * 120 * SYSTEMS.A.imp * 0.0183) / csa;
  const string = 8 * SYSTEMS.A.vmp;
  const vd = step(week2, 'voltage-drop');
  accepts(vd.q, (drop(4) / string) * 100, 0, 'drop, 4 mm²');
  recognises(vd.q, (drop(4) / 2 / string) * 100, 0, 'no factor of 2');
  recognises(vd.q, drop(4), 0, 'volts');
  accepts(vd.retry, (drop(6) / string) * 100, 0, 'drop, 6 mm²');
  recognises(vd.retry, drop(6), 0, 'volts');
  recognises(vd.retry, ((drop(4) * 6) / 4 / string) * 100, 0, 'multiplied by 6/4');

  const pct4 = (drop(4) / string) * 100;
  const pct6 = (drop(6) / string) * 100;
  assert.ok(pct4 > 3 && pct4 < 5, '4 mm² sits between the recommendation and the limit');
  assert.ok(pct6 < 3, '6 mm² is within the recommendation');
  assert.equal(vd.q.parts[1].options.findIndex((o) => o.ok), 1);
  assert.equal(vd.retry.parts[1].options.findIndex((o) => o.ok), 0);
});
