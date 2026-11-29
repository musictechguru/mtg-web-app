import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveQuestion, drawQuickFire } from '../../public/toolkit/core/quickfire.js';
import { mulberry32 } from '../../public/toolkit/core/sources.js';
import { noteMs } from '../../public/toolkit/core/music.js';

const fixed = (id, level) => ({ id, level, prompt: `Question ${id}?`, options: [`right ${id}`, 'wrong a', 'wrong b', 'wrong c'], explain: `Because ${id}.` });
const bank = [
  ...['l2a', 'l2b', 'l2c', 'l2d', 'l2e', 'l2f'].map(id => fixed(id, 2)),
  ...['anyA', 'anyB', 'anyC'].map(id => fixed(id, 'any')),
  ...['l1a', 'l1b', 'l1c', 'l1d', 'l1e'].map(id => fixed(id, 1)),
];
const level2 = new Set(['l2a', 'l2b', 'l2c', 'l2d', 'l2e', 'l2f']);
const anyIds = new Set(['anyA', 'anyB', 'anyC']);

test('resolveQuestion shuffles the options but keeps track of the right one', () => {
  const q = resolveQuestion(bank[0], { bpm: 125, rng: mulberry32(7) });
  assert.deepEqual([...q.options].sort(), [...bank[0].options].sort());
  assert.equal(q.options[q.answer], 'right l2a');
  assert.equal(q.prompt, 'Question l2a?');
  assert.equal(q.explain, 'Because l2a.');
});

test('resolveQuestion gives the same order for the same seed', () => {
  const a = resolveQuestion(bank[0], { bpm: 125, rng: mulberry32(7) });
  const b = resolveQuestion(bank[0], { bpm: 125, rng: mulberry32(7) });
  assert.deepEqual(a, b);
});

test('a level draw takes five different questions tagged to that level first', () => {
  const qs = drawQuickFire(bank, { level: 2, bpm: 125, rng: mulberry32(1) });
  assert.equal(qs.length, 5);
  assert.equal(new Set(qs.map(q => q.id)).size, 5);
  assert.ok(qs.every(q => level2.has(q.id)));
});

test('questions already seen give way to unseen level and any-level questions', () => {
  const seen = ['l2a', 'l2b', 'l2c', 'l2d'];
  const ids = drawQuickFire(bank, { level: 2, seen, bpm: 125, rng: mulberry32(2) }).map(q => q.id);
  assert.equal(ids.length, 5);
  assert.ok(ids.includes('l2e') && ids.includes('l2f'));
  assert.equal(ids.filter(id => anyIds.has(id)).length, 3);
});

test('a big draw returns the level, any-level and earlier-level pools, each question once', () => {
  const ids = drawQuickFire(bank, { level: 2, bpm: 125, rng: mulberry32(3), count: 20 }).map(q => q.id);
  assert.equal(ids.length, 14);
  assert.equal(new Set(ids).size, 14);
  assert.ok(ids.slice(0, 6).every(id => level2.has(id)), 'the level’s own questions come first');
});

test('once a level and the any-level questions are all seen, a retry draws unseen earlier-level questions', () => {
  const seen = [...level2, ...anyIds];
  const ids = drawQuickFire(bank, { level: 2, seen, bpm: 125, rng: mulberry32(5) }).map(q => q.id);
  assert.equal(ids.length, 5);
  assert.ok(ids.every(id => id.startsWith('l1')), ids.join(','));
});

test('a draw never uses questions from later levels', () => {
  const seen = ['l1a', 'l1b', 'l1c', 'l1d', 'l1e', ...anyIds];
  const ids = drawQuickFire(bank, { level: 1, seen, bpm: 125, rng: mulberry32(6), count: 20 }).map(q => q.id);
  assert.ok(ids.every(id => !id.startsWith('l2')), ids.join(','));
});

test('a generated question is built with the task tempo', () => {
  let gotBpm = null;
  const entry = {
    id: 'calc', level: 2,
    make: ({ bpm }) => {
      gotBpm = bpm;
      return { prompt: `At ${bpm} BPM, how long is a 1/4 delay?`, options: [String(noteMs('1/4', bpm)), '240', '360', '960'], explain: '60,000 ÷ BPM.' };
    },
  };
  const q = resolveQuestion(entry, { bpm: 125, rng: mulberry32(4) });
  assert.equal(gotBpm, 125);
  assert.equal(q.options[q.answer], '480');
  assert.equal(q.prompt, 'At 125 BPM, how long is a 1/4 delay?');
});
