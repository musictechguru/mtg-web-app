import test from 'node:test';
import assert from 'node:assert/strict';
import { createProgress } from '../../public/toolkit/core/progress.js';

function fakeStore() {
  const data = {};
  return { data, get: (k, d) => (k in data ? JSON.parse(JSON.stringify(data[k])) : d), set: (k, v) => { data[k] = JSON.parse(JSON.stringify(v)); } };
}

test('a fresh task starts on level 1', () => {
  assert.equal(createProgress(fakeStore()).unlockedLevel('x'), 1);
});

test('passing level 1 unlocks level 2 and saves it under rec_<id>', () => {
  const store = fakeStore();
  const p = createProgress(store);
  p.markPassed('x', 1);
  assert.equal(p.unlockedLevel('x'), 2);
  assert.equal(store.data.rec_x.passed[0], true);
});

test('progress is read back from the store in a new session', () => {
  const store = fakeStore();
  createProgress(store).markPassed('x', 1);
  createProgress(store).markPassed('x', 2);
  assert.equal(createProgress(store).unlockedLevel('x'), 3);
});

test('level 5 is the most that can be unlocked', () => {
  const p = createProgress(fakeStore());
  for (let level = 1; level <= 5; level++) p.markPassed('x', level);
  assert.equal(p.unlockedLevel('x'), 5);
});

test('progress survives a throwing store', () => {
  const store = { get() { throw new Error('blocked'); }, set() { throw new Error('blocked'); } };
  const p = createProgress(store);
  assert.doesNotThrow(() => p.markPassed('x', 1));
  assert.equal(p.unlockedLevel('x'), 2);
});

test('attempts and the best Quick-Fire score are kept per level', () => {
  const store = fakeStore();
  const p = createProgress(store);
  p.recordAttempt('x', 2);
  p.recordAttempt('x', 2);
  p.recordQuickFire('x', 2, 4);
  p.recordQuickFire('x', 2, 3);
  assert.equal(store.data.rec_x.attempts[1], 2);
  assert.equal(store.data.rec_x.qf[1], 4);
});

test('seen Quick-Fire questions build up without repeats', () => {
  const p = createProgress(fakeStore());
  p.addSeen('x', ['a', 'b']);
  p.addSeen('x', ['b', 'c']);
  assert.deepEqual(p.seenQuestions('x'), ['a', 'b', 'c']);
});

test('saved junk is ignored rather than crashing', () => {
  const store = fakeStore();
  store.data.rec_x = { passed: 'nope' };
  assert.equal(createProgress(store).unlockedLevel('x'), 1);
});
