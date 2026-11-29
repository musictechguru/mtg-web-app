import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));

test('the checker passes the valid fixture, fails the invalid one and exits 1', () => {
  const run = spawnSync(process.execPath, ['scripts/check-fx-tasks.mjs', 'tests/toolkit/fixtures/tasks-index.js'], { cwd: root, encoding: 'utf8' });
  assert.equal(run.status, 1, run.stderr);
  assert.match(run.stdout, /^✓ fixture-valid: 0 errors, \d+ warnings, \d+ unverified$/m);
  assert.match(run.stdout, /^✗ fixture-invalid: \d+ errors$/m);
  assert.match(run.stdout, /^ {2}levels: /m);
});
