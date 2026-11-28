import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionSetting } from '../../public/toolkit/core/settings.js';

test('a setting holds its value for the session when storage silently drops writes', () => {
  // Like the toolkit's store when localStorage is blocked: reads give the default, writes vanish.
  const blocked = { get: (k, d) => d, set() {} };
  const moreTime = createSessionSetting(blocked, 'qfMoreTime', false);
  moreTime.set(true);
  assert.equal(moreTime.get(), true);
});

test('a setting starts from what storage saved and writes changes back', () => {
  const data = { qfMoreTime: true };
  const store = { get: (k, d) => (k in data ? data[k] : d), set: (k, v) => { data[k] = v; } };
  const moreTime = createSessionSetting(store, 'qfMoreTime', false);
  assert.equal(moreTime.get(), true);
  moreTime.set(false);
  assert.equal(data.qfMoreTime, false);
  assert.equal(moreTime.get(), false);
});

test('a store that throws falls back to the default and still remembers changes', () => {
  const broken = { get() { throw new Error('blocked'); }, set() { throw new Error('blocked'); } };
  const moreTime = createSessionSetting(broken, 'qfMoreTime', false);
  assert.equal(moreTime.get(), false);
  assert.doesNotThrow(() => moreTime.set(true));
  assert.equal(moreTime.get(), true);
});
