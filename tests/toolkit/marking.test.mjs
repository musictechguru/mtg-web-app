import test from 'node:test';
import assert from 'node:assert/strict';
import { expandKey, compareValue, markAttempt, hintLines } from '../../public/toolkit/core/marking.js';

const fakePlugin = {
  params: [
    { id: 'L.feedback', unit: '%' },
    { id: 'R.feedback', unit: '%' },
    { id: 'L.delaySync', unit: 'beats' },
    { id: 'R.delaySync', unit: 'beats' },
    { id: 'L.lowCut', unit: 'Hz' },
    { id: 'routing', control: 'menu', unit: '' },
  ],
  pairs: { feedback: ['L.feedback', 'R.feedback'], delaySync: ['L.delaySync', 'R.delaySync'] },
  paramLabel: id => id,
  format: (id, v) => String(v),
  describe: (id, d) => (d === 'high' ? 'too high' : 'too low'),
};

const level = {
  exact: ['delaySync'],
  tolerance: { feedback: 10 },
  target: { 'L.delaySync': 0.75, 'R.delaySync': 0.75, 'L.feedback': 30, 'R.feedback': 30 },
};

test('expandKey turns a pair key into both sides and leaves a plain id alone', () => {
  assert.deepEqual(expandKey(fakePlugin, 'feedback'), ['L.feedback', 'R.feedback']);
  assert.deepEqual(expandKey(fakePlugin, 'routing'), ['routing']);
});

test('a % value within 10 points passes', () => {
  assert.equal(compareValue({ unit: '%' }, 30, 38, 10).ok, true);
});

test('a % value 11 points under the target fails as low', () => {
  assert.deepEqual(compareValue({ unit: '%' }, 30, 41, 10), { ok: false, direction: 'low' });
});

test('a delay time 4 ms out passes and 6 ms out fails', () => {
  assert.equal(compareValue({ unit: 'ms' }, 360, 364, 5).ok, true);
  assert.equal(compareValue({ unit: 'ms' }, 360, 366, 5).ok, false);
});

test('a frequency within a third of an octave passes', () => {
  assert.equal(compareValue({ unit: 'Hz' }, 1000, 1250, 1 / 3).ok, true);
  assert.equal(compareValue({ unit: 'Hz' }, 1000, 1300, 1 / 3).ok, false);
});

test('exact numbers pass within 1e-6', () => {
  assert.equal(compareValue({}, 0.75, 0.75 + 1e-9).ok, true);
});

test('an exact number below the target fails as low', () => {
  assert.equal(compareValue({}, 0.75, 1).direction, 'low');
});

test('a different menu choice fails with no direction', () => {
  assert.deepEqual(compareValue({}, 'Straight', 'Ping Pong L/R'), { ok: false, direction: null });
});

test('a matching attempt passes even when an unmarked control differs', () => {
  const settings = { ...level.target, routing: 'Ping Pong L/R' };
  const result = markAttempt(fakePlugin, level, settings);
  assert.equal(result.pass, true);
  assert.deepEqual(result.rows.map(r => r.id), ['L.delaySync', 'R.delaySync', 'L.feedback', 'R.feedback']);
  assert.deepEqual(result.rows.map(r => r.kind), ['exact', 'exact', 'tolerance', 'tolerance']);
});

test('a wrong right-hand delay fails and is reported as too high', () => {
  const settings = { ...level.target, 'R.delaySync': 1 };
  const result = markAttempt(fakePlugin, level, settings);
  assert.equal(result.pass, false);
  const row = result.rows.find(r => r.id === 'R.delaySync');
  assert.equal(row.ok, false);
  assert.equal(row.direction, 'high');
  assert.equal(row.yours, '1');
  assert.equal(row.target, '0.75');
  assert.deepEqual(hintLines(fakePlugin, result.rows), ['R.delaySync: too high']);
});

test('a failed menu row gives a "not the same setting" hint', () => {
  const menuLevel = { exact: ['routing'], tolerance: {}, target: { routing: 'Straight' } };
  const result = markAttempt(fakePlugin, menuLevel, { routing: 'Crossfeed' });
  assert.deepEqual(hintLines(fakePlugin, result.rows), ['routing: not the same setting']);
});
