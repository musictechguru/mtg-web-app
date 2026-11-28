import test from 'node:test';
import assert from 'node:assert/strict';
import { valueToPos, posToValue } from '../../public/toolkit/core/knob.js';

const synced = { id: 'L.delaySync', unit: 'beats', min: 0.0625, max: 4 };
const ms = { id: 'L.delayMs', unit: 'ms', min: 0, max: 10000, step: 1 };
const hz = { id: 'L.lowCut', unit: 'Hz', min: 10, max: 20000 };
const pct = { id: 'L.feedback', unit: '%', min: 0, max: 100, step: 1 };

test('a synced knob whose Note grid fills its whole range never produces NaN', () => {
  // Note set to 1/1: one grid step (4 beats) is also the maximum.
  assert.equal(valueToPos(synced, 4, [4, 4]), 0);
  assert.equal(posToValue(synced, 0.7, [4, 4]), 4);
});

test('a synced knob moves in whole steps of the Note grid', () => {
  assert.equal(posToValue(synced, 0, [0.25, 4]), 0.25);
  assert.equal(posToValue(synced, 1, [0.25, 4]), 4);
  assert.equal(posToValue(synced, 0.14, [0.25, 4]), 0.75);
});

test('a ms knob gives finer control at short delay times', () => {
  const pos = valueToPos(ms, 360, [0, 10000]);
  assert.ok(Math.abs(pos - Math.sqrt(0.036)) < 1e-9);
  assert.equal(posToValue(ms, pos, [0, 10000]), 360);
});

test('a Hz knob is logarithmic', () => {
  assert.ok(Math.abs(valueToPos(hz, Math.sqrt(10 * 20000), [10, 20000]) - 0.5) < 1e-9);
});

test('a % knob is linear and snaps to its step, clamped to the ends', () => {
  assert.equal(posToValue(pct, 0.305, [0, 100]), 31);
  assert.equal(posToValue(pct, 1.4, [0, 100]), 100);
  assert.equal(posToValue(pct, -0.2, [0, 100]), 0);
});
