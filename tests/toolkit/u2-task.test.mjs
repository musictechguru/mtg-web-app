import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import u2 from '../../public/toolkit/tasks/delay-u2-streets.js';
import tasks from '../../public/toolkit/tasks/index.js';
import plugins from '../../public/toolkit/plugins/index.js';
import stereoDelay from '../../public/toolkit/plugins/stereo-delay.js';
import { validateTask } from '../../public/toolkit/core/validate.js';
import { resolveLevel } from '../../public/toolkit/core/levels.js';
import { resolveQuestion, drawQuickFire } from '../../public/toolkit/core/quickfire.js';
import { mulberry32 } from '../../public/toolkit/core/sources.js';

const root = fileURLToPath(new URL('../../', import.meta.url));

test('the U2 task passes the task checker', () => {
  assert.deepEqual(validateTask(u2, plugins).errors, []);
});

test('the U2 task gives the checker nothing to warn about, so no level can be passed by default', () => {
  assert.deepEqual(validateTask(u2, plugins).warnings, []);
});

test('the task list contains the U2 task', () => {
  assert.ok(tasks.includes(u2));
});

test('level 1 hides a dotted 1/8 on both sides: 360 ms at 125 BPM', () => {
  const r = resolveLevel(u2, 0, stereoDelay, mulberry32(1));
  assert.equal(r.bpm, 125);
  assert.equal(stereoDelay.delaySeconds(r.target, 'R', 125), 0.36);
  assert.equal(stereoDelay.delaySeconds(r.target, 'L', 125), 0.36);
});

test('level 2 hides a 1/8, a dotted 1/8 or a 1/4', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const r = resolveLevel(u2, 1, stereoDelay, mulberry32(seed));
    assert.ok([0.5, 0.75, 1].includes(r.target['L.delaySync']));
    assert.equal(r.target['L.delaySync'], r.target['R.delaySync']);
  }
});

test('level 4 is the two-delay setup: 540 ms left, 360 ms right at 125 BPM', () => {
  const r = resolveLevel(u2, 3, stereoDelay, mulberry32(1));
  assert.equal(stereoDelay.delaySeconds(r.target, 'L', 125), 0.54);
  assert.equal(stereoDelay.delaySeconds(r.target, 'R', 125), 0.36);
  assert.deepEqual(r.source, { kind: 'synth', id: 'clean-guitar', pattern: 'eighths' });
  assert.ok(r.target['R.outputMix'] > r.target['L.outputMix'], 'right repeats louder than left');
});

test('level 5 changes the tempo within 90 to 140 BPM', () => {
  const bpms = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const r = resolveLevel(u2, 4, stereoDelay, mulberry32(seed));
    assert.ok(r.bpm >= 90 && r.bpm <= 140);
    bpms.add(r.bpm);
  }
  assert.ok(bpms.size > 1);
});

test('the level-1 dotted-1/8 question is worked out from the task tempo', () => {
  const entry = u2.quickfire.find(q => q.level === 1 && typeof q.make === 'function');
  const q = resolveQuestion(entry, { bpm: 125, rng: mulberry32(1) });
  assert.equal(q.options[q.answer], '360 ms');
});

test('a second Quick-Fire on level 1 brings in new questions', () => {
  const first = drawQuickFire(u2.quickfire, { level: 1, bpm: 125, rng: mulberry32(1) }).map(q => q.id);
  const second = drawQuickFire(u2.quickfire, { level: 1, seen: first, bpm: 125, rng: mulberry32(2) }).map(q => q.id);
  assert.ok(second.some(id => !first.includes(id)), `same questions again: ${second.join(', ')}`);
});

test('the 9/32 question gives 540 ms at 125 BPM', () => {
  const entry = u2.quickfire.find(q => q.level === 4 && typeof q.make === 'function');
  const q = resolveQuestion(entry, { bpm: 125, rng: mulberry32(1) });
  assert.equal(q.options[q.answer], '540 ms');
});

test('the task stays a draft with the clip chosen but no start time yet', () => {
  assert.equal(u2.status, 'draft');
  assert.equal(u2.reference.start, null);
  assert.equal(u2.reference.youtubeId, 'GzZWSrr5wFI');
});

test('the reveal works out its ms figures from the tempo', () => {
  assert.match(u2.reveal.logic({ bpm: 125 }), /360 ms/);
  assert.match(u2.reveal.logic({ bpm: 100 }), /450 ms/);
});

test('npm run check:fx-tasks passes the U2 task', () => {
  const run = spawnSync('npm', ['run', '--silent', 'check:fx-tasks'], { cwd: root, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /^✓ delay-u2-streets: 0 errors/m);
});
