import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveLevel, startSettings } from '../../public/toolkit/core/levels.js';
import { mulberry32 } from '../../public/toolkit/core/sources.js';
import stereoDelay from '../../public/toolkit/plugins/stereo-delay.js';
import { validTask } from './fixtures/tasks-index.js';

test('pair keys in a target set both sides, on top of the plugin defaults', () => {
  const r = resolveLevel(validTask(), 0, stereoDelay, mulberry32(3));
  assert.equal(r.target['L.delaySync'], 0.75);
  assert.equal(r.target['R.delaySync'], 0.75);
  assert.equal(r.target['L.feedback'], 30);
  assert.equal(r.target['R.feedback'], 30);
  assert.equal(r.target['L.outputMix'], 50, 'unset controls keep their defaults');
  assert.equal(r.bpm, 120);
  assert.deepEqual(r.source, { kind: 'synth', id: 'clean-guitar', pattern: 'sparse' });
});

test('a task with an audio file plays that file at its own tempo', () => {
  const task = validTask();
  task.source = { kind: 'file', url: '/Audio/Audio_effect_quiz_audio/guitar-dry.mp3', bpm: 96 };
  const r = resolveLevel(task, 0, stereoDelay, mulberry32(1));
  assert.deepEqual(r.source, { kind: 'file', url: '/Audio/Audio_effect_quiz_audio/guitar-dry.mp3' });
  assert.equal(r.bpm, 96);
});

test('the plugin tidies the resolved target (Note grid follows the delay)', () => {
  const r = resolveLevel(validTask(), 0, stereoDelay, mulberry32(3));
  assert.equal(r.target['L.note'], '1/16');
});

test('a random pair key gives both sides the same pick while Stereo Link is on', () => {
  const r = resolveLevel(validTask(), 1, stereoDelay, mulberry32(3));
  assert.ok([0.5, 0.75, 1].includes(r.target['L.delaySync']));
  assert.equal(r.target['L.delaySync'], r.target['R.delaySync']);
});

test('a random pair key picks each side separately when Stereo Link is off', () => {
  const task = validTask();
  task.levels[1].target.stereoLink = false;
  const values = [0, 0.99];
  const rng = () => values.shift();
  const r = resolveLevel(task, 1, stereoDelay, rng);
  assert.equal(r.target['L.delaySync'], 0.5);
  assert.equal(r.target['R.delaySync'], 1);
});

test('a random tempo is a whole BPM in range and a random source is a real source', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const r = resolveLevel(validTask(), 4, stereoDelay, mulberry32(seed));
    assert.ok(Number.isInteger(r.bpm) && r.bpm >= 90 && r.bpm <= 140, `bpm ${r.bpm}`);
    assert.ok(['clean-guitar', 'perc'].includes(r.source.id));
    assert.equal(r.source.pattern, 'sparse');
    assert.equal(r.source.kind, 'synth');
  }
});

test('a stepped range picks a value on the step inside the range', () => {
  const task = validTask();
  task.levels[1].random = { feedback: { min: 20, max: 40, step: 5 } };
  for (let seed = 1; seed <= 20; seed++) {
    const v = resolveLevel(task, 1, stereoDelay, mulberry32(seed)).target['L.feedback'];
    assert.ok(v >= 20 && v <= 40 && v % 5 === 0, `feedback ${v}`);
  }
});

test('marking rules and locks carry through unchanged', () => {
  const task = validTask();
  const r = resolveLevel(task, 4, stereoDelay, mulberry32(9));
  assert.deepEqual(r.exact, ['delaySync']);
  assert.deepEqual(r.tolerance, { feedback: 10 });
  assert.deepEqual(r.locked, ['tempoSync']);
});

test('the panel starts from the defaults, then the task start, then the locked targets', () => {
  const task = validTask();
  task.start = { feedback: 0, outputMix: 0, tempoSync: false };
  const r = resolveLevel(task, 0, stereoDelay, mulberry32(1));
  const s = startSettings(task, stereoDelay, r);
  assert.equal(s['L.feedback'], 0);
  assert.equal(s['R.outputMix'], 0);
  assert.equal(s.tempoSync, true, 'a locked control takes the level target, whatever the start says');
  assert.equal(s['L.delaySync'], 0.5, 'unmarked, unlocked controls keep the plugin default');
});

test('without a task start the panel starts at the defaults plus the locked targets', () => {
  const task = validTask();
  const r = resolveLevel(task, 0, stereoDelay, mulberry32(1));
  assert.equal(startSettings(task, stereoDelay, r)['L.feedback'], 25);
});

test('the same seed resolves the same level', () => {
  const a = resolveLevel(validTask(), 4, stereoDelay, mulberry32(11));
  const b = resolveLevel(validTask(), 4, stereoDelay, mulberry32(11));
  assert.deepEqual(a, b);
});
