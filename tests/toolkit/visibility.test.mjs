import test from 'node:test';
import assert from 'node:assert/strict';
import { canShowDrafts, visibleTasks } from '../../public/toolkit/core/visibility.js';
import plugins from '../../public/toolkit/plugins/index.js';
import { validTask } from './fixtures/tasks-index.js';

test('drafts show on local development servers', () => {
  for (const hostname of ['localhost', '127.0.0.1', '[::1]', 'mtg.localhost']) {
    assert.equal(canShowDrafts({ hostname, port: '5173', search: '' }), true, hostname);
  }
});

test('drafts stay hidden in the phone app, which serves https://localhost with no port', () => {
  assert.equal(canShowDrafts({ hostname: 'localhost', port: '', search: '' }), false);
  assert.equal(canShowDrafts({ hostname: 'localhost', search: '' }), false);
});

test('drafts show on the live site only with drafts=1', () => {
  assert.equal(canShowDrafts({ hostname: 'musictechguru.com', port: '', search: '?drafts=1' }), true);
  assert.equal(canShowDrafts({ hostname: 'musictechguru.com', port: '', search: '?embed=1&drafts=1' }), true);
  assert.equal(canShowDrafts({ hostname: 'musictechguru.com', port: '', search: '' }), false);
  assert.equal(canShowDrafts({ hostname: 'musictechguru.com', port: '', search: '?drafts=0' }), false);
});

test('students on the live site only see live tasks', () => {
  const tasks = [{ id: 'a', status: 'live' }, { id: 'b', status: 'draft' }];
  assert.deepEqual(visibleTasks(tasks, { hostname: 'musictechguru.com', port: '', search: '' }).map(t => t.id), ['a']);
  assert.deepEqual(visibleTasks(tasks, { hostname: 'localhost', port: '5173', search: '' }).map(t => t.id), ['a', 'b']);
});

test('a task marked live that fails the checker is not shown', () => {
  const broken = { ...validTask(), id: 'broken-live', status: 'live' }; // no checked.by, no YouTube start
  const shown = visibleTasks([broken], { hostname: 'musictechguru.com', port: '', search: '' }, plugins);
  assert.deepEqual(shown, []);
});

test('a draft that fails the checker still shows to Thor while previewing', () => {
  const draft = { ...validTask(), id: 'rough-draft', levels: [] };
  const shown = visibleTasks([draft], { hostname: 'localhost', port: '5173', search: '' }, plugins);
  assert.deepEqual(shown.map(t => t.id), ['rough-draft']);
});
