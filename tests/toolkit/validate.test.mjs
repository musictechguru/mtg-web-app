import test from 'node:test';
import assert from 'node:assert/strict';
import { validateTask } from '../../public/toolkit/core/validate.js';
import plugins from '../../public/toolkit/plugins/index.js';
import { validTask } from './fixtures/tasks-index.js';

const hasMessage = (list, text) => list.some(m => m.includes(text));

test('the fixture task is valid', () => {
  const { errors } = validateTask(validTask(), plugins);
  assert.deepEqual(errors, []);
});

test('every plugin value still to be confirmed is listed as unverified', () => {
  const { unverified } = validateTask(validTask(), plugins);
  assert.ok(unverified.includes('L.feedback'));
  assert.equal(unverified.length, plugins['stereo-delay'].params.filter(p => p.verified !== true).length);
});

test('a level marking no controls is an error on that level', () => {
  const task = validTask();
  task.levels[2].exact = [];
  assert.ok(hasMessage(validateTask(task, plugins).errors, 'levels[2].exact'));
});

test('marking a control the level never sets is an error', () => {
  const task = validTask();
  task.levels[0].tolerance = { outputMix: 10 };
  assert.ok(hasMessage(validateTask(task, plugins).errors, 'levels[0].tolerance'));
});

test('a level short of Quick-Fire questions is an error', () => {
  const task = validTask();
  task.quickfire = task.quickfire.filter(q => q.id !== 'q3-4');
  assert.ok(hasMessage(validateTask(task, plugins).errors, 'quickfire: level 3 has 4 entries (needs 5)'));
});

test('a malformed YouTube id is an error', () => {
  const task = validTask();
  task.reference.youtubeId = 'abc';
  assert.ok(hasMessage(validateTask(task, plugins).errors, 'reference.youtubeId'));
});

test('a live task needs someone to have checked it', () => {
  const task = validTask();
  task.status = 'live';
  task.reference.youtubeId = 'GzZWSrr5wFI';
  task.reference.start = 30;
  assert.ok(hasMessage(validateTask(task, plugins).errors, 'status live needs checked.by'));
});

test('a live task cannot use a plugin with unverified values', () => {
  const task = validTask();
  Object.assign(task, { status: 'live', checked: { by: 'Thor', date: '2026-12-01' } });
  Object.assign(task.reference, { youtubeId: 'GzZWSrr5wFI', start: 30 });
  const { errors } = validateTask(task, plugins);
  assert.ok(errors.some(m => m.includes('unverified') && m.includes('L.feedback')));
});

function liveReady() {
  const task = validTask();
  Object.assign(task, { status: 'live', checked: { by: 'Thor', date: '2026-12-01' } });
  Object.assign(task.reference, { youtubeId: 'GzZWSrr5wFI', start: 30 });
  return task;
}
const confirmedPlugin = provisional => ({
  ...plugins['stereo-delay'],
  params: plugins['stereo-delay'].params.map(p => ({ ...p, verified: true })),
  provisional,
});

test('a live task cannot use a plugin whose sound is still provisional', () => {
  const { errors } = validateTask(liveReady(), { 'stereo-delay': confirmedPlugin(['Output Mix law']) });
  assert.ok(errors.some(m => m.includes('provisional') && m.includes('Output Mix law')));
});

test('the live gate opens once every value and behaviour is confirmed', () => {
  const { errors } = validateTask(liveReady(), { 'stereo-delay': confirmedPlugin([]) });
  assert.deepEqual(errors, []);
});

test('Stereo Delay lists the behaviours still waiting on the Logic checklist', () => {
  assert.ok(Array.isArray(plugins['stereo-delay'].provisional));
  assert.ok(plugins['stereo-delay'].provisional.length > 0);
});

test('a loose % tolerance is a warning, not an error', () => {
  const task = validTask();
  task.levels[0].tolerance = { feedback: 20 };
  const { errors, warnings } = validateTask(task, plugins);
  assert.deepEqual(errors, []);
  assert.ok(hasMessage(warnings, 'levels[0].tolerance'));
});

test('a brief that hard-codes a tempo is an error', () => {
  const task = validTask();
  task.levels[1].brief = 'Set a dotted 1/8 at 125 BPM.';
  assert.ok(hasMessage(validateTask(task, plugins).errors, 'levels[1].brief'));
});

test('a target value outside the control\'s range is an error', () => {
  const task = validTask();
  task.levels[0].target = { ...task.levels[0].target, feedback: 150 };
  assert.ok(hasMessage(validateTask(task, plugins).errors, 'levels[0].target'));
});

test('a menu value Logic does not offer is an error', () => {
  const task = validTask();
  task.levels[0].target = { ...task.levels[0].target, routing: 'Sideways' };
  assert.ok(hasMessage(validateTask(task, plugins).errors, 'levels[0].target'));
});

test('a generated question that breaks is an error on that entry', () => {
  const task = validTask();
  task.quickfire.push({ id: 'broken', level: 2, make: () => ({ prompt: 'x', options: ['a', 'a'], explain: '' }) });
  assert.ok(hasMessage(validateTask(task, plugins).errors, 'quickfire[broken]'));
});

test('a reveal with no https source is an error', () => {
  const task = validTask();
  task.reveal.sources = ['example.com'];
  assert.ok(hasMessage(validateTask(task, plugins).errors, 'reveal.sources'));
});

test('an unknown plugin is an error', () => {
  const task = validTask();
  task.plugin = 'space-echo';
  assert.ok(hasMessage(validateTask(task, plugins).errors, 'plugin'));
});
