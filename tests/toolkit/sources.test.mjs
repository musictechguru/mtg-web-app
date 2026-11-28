import test from 'node:test';
import assert from 'node:assert/strict';
import { SOURCE_IDS, PATTERNS, mulberry32, renderSource, renderClick } from '../../public/toolkit/core/sources.js';

const peakOf = d => d.reduce((m, v) => Math.max(m, Math.abs(v)), 0);

test('a sparse clean-guitar loop at 125 BPM is two bars long with notes on beats 1 and 3', () => {
  const src = renderSource('clean-guitar', { bpm: 125 });
  assert.equal(src.length, 169344);
  assert.equal(src.data.length, 169344);
  assert.deepEqual(src.onsets, [0, 42336, 84672, 127008]);
  assert.ok(Math.abs(peakOf(src.data) - 0.7) < 1e-6);
});

test('a note actually sounds at each onset', () => {
  const src = renderSource('clean-guitar', { bpm: 125 });
  for (const at of src.onsets) {
    const slice = src.data.subarray(at, at + 441);
    assert.ok(peakOf(slice) > 0.1, `silent at ${at}`);
  }
});

test('the same seed gives the same loop and a different seed changes it', () => {
  const a = renderSource('clean-guitar', { bpm: 125, seed: 1 });
  const b = renderSource('clean-guitar', { bpm: 125, seed: 1 });
  const c = renderSource('clean-guitar', { bpm: 125, seed: 2 });
  assert.deepEqual(a.data, b.data);
  assert.notDeepEqual(a.data, c.data);
});

test('the eighths pattern has 16 notes an eighth note apart', () => {
  const src = renderSource('clean-guitar', { bpm: 125, pattern: 'eighths' });
  assert.equal(src.onsets.length, 16);
  for (let i = 1; i < 16; i++) assert.equal(src.onsets[i] - src.onsets[i - 1], 10584);
});

test('the perc source is a short hit on beats 1 and 3 that dies away before beat 2', () => {
  const src = renderSource('perc', { bpm: 125 });
  assert.deepEqual(src.onsets, [0, 42336, 84672, 127008]);
  assert.ok(peakOf(src.data.subarray(0, 1764)) > 0.1);
  assert.ok(peakOf(src.data.subarray(4410, 21168)) < 1e-3);
});

test('the click has one blip per beat and silence between blips', () => {
  const click = renderClick({ bpm: 125 });
  assert.equal(click.length, 169344);
  assert.ok(peakOf(click.subarray(0, 2205)) > 0.1);
  const quiet = click.subarray(Math.round(0.06 * 44100), Math.round(0.47 * 44100));
  assert.ok(quiet.every(v => Math.abs(v) < 1e-6));
  assert.ok(peakOf(click.subarray(21168, 21168 + 2205)) > 0.1, 'beat 2 blip');
});

test('the click accents beat 1 of each bar', () => {
  const click = renderClick({ bpm: 125 });
  assert.ok(peakOf(click.subarray(0, 2205)) > peakOf(click.subarray(21168, 21168 + 2205)));
});

test('an unknown source or pattern throws', () => {
  assert.throws(() => renderSource('banjo', { bpm: 120 }), /banjo/);
  assert.throws(() => renderSource('perc', { bpm: 120, pattern: 'eighths' }), /eighths/);
});

test('the source and pattern lists match what renderSource accepts', () => {
  assert.deepEqual(SOURCE_IDS, ['clean-guitar', 'perc']);
  for (const id of SOURCE_IDS) for (const pattern of PATTERNS[id]) assert.ok(renderSource(id, { bpm: 100, pattern }).length > 0);
});

test('mulberry32 is deterministic and stays in [0, 1)', () => {
  const a = mulberry32(5), b = mulberry32(5);
  for (let i = 0; i < 100; i++) {
    const v = a();
    assert.equal(v, b());
    assert.ok(v >= 0 && v < 1);
  }
});
