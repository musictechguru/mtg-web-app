import test from 'node:test';
import assert from 'node:assert/strict';
import { NOTES, beatMs, beatsToMs, noteMs, noteByBeats, octaves } from '../../public/toolkit/core/music.js';

test('a dotted 1/8 at 125 BPM is 360 ms', () => {
  assert.equal(noteMs('1/8.', 125), 360);
});

test('a 1/4 at 120 BPM is 500 ms', () => {
  assert.equal(noteMs('1/4', 120), 500);
});

test('a 1/8 triplet at 120 BPM is a third of a beat', () => {
  assert.ok(Math.abs(noteMs('1/8T', 120) - 166.6667) < 1e-3);
});

test('9/32 (1.125 beats) at 125 BPM is 540 ms', () => {
  assert.equal(beatsToMs(1.125, 125), 540);
});

test('one beat at 100 BPM is 600 ms', () => {
  assert.equal(beatMs(100), 600);
});

test('0.75 beats is a dotted quaver', () => {
  assert.equal(noteByBeats(0.75).uk, 'dotted quaver');
  assert.equal(noteByBeats(0.75).id, '1/8.');
});

test('1.125 beats is not a standard note', () => {
  assert.equal(noteByBeats(1.125), null);
});

test('an unknown note id throws', () => {
  assert.throws(() => noteMs('1/7', 120), /Unknown note: 1\/7/);
});

test('NOTES lists 14 values from the semibreve down to the demisemiquaver', () => {
  assert.equal(NOTES.length, 14);
  assert.deepEqual(NOTES[0], { id: '1/1', beats: 4, uk: 'semibreve' });
  assert.deepEqual(NOTES[13], { id: '1/32', beats: 0.125, uk: 'demisemiquaver' });
});

test('octaves measures the distance between two frequencies', () => {
  assert.equal(octaves(1000, 2000), 1);
  assert.equal(octaves(2000, 1000), 1);
});
