import test from 'node:test';
import assert from 'node:assert/strict';
import { canShowDrafts, visibleTasks } from '../../public/toolkit/core/visibility.js';

test('drafts show on local development hosts', () => {
  for (const hostname of ['localhost', '127.0.0.1', '[::1]', 'mtg.localhost']) {
    assert.equal(canShowDrafts({ hostname, search: '' }), true, hostname);
  }
});

test('drafts show on the live site only with drafts=1', () => {
  assert.equal(canShowDrafts({ hostname: 'musictechguru.com', search: '?drafts=1' }), true);
  assert.equal(canShowDrafts({ hostname: 'musictechguru.com', search: '?embed=1&drafts=1' }), true);
  assert.equal(canShowDrafts({ hostname: 'musictechguru.com', search: '' }), false);
  assert.equal(canShowDrafts({ hostname: 'musictechguru.com', search: '?drafts=0' }), false);
});

test('students on the live site only see live tasks', () => {
  const tasks = [{ id: 'a', status: 'live' }, { id: 'b', status: 'draft' }];
  assert.deepEqual(visibleTasks(tasks, { hostname: 'musictechguru.com', search: '' }).map(t => t.id), ['a']);
  assert.deepEqual(visibleTasks(tasks, { hostname: 'localhost', search: '' }).map(t => t.id), ['a', 'b']);
});
