import test from 'node:test';
import assert from 'node:assert/strict';
import { formatTime, watchUrl } from '../../public/toolkit/youtube.js';

test('formatTime writes seconds as m:ss', () => {
  assert.equal(formatTime(0), '0:00');
  assert.equal(formatTime(65), '1:05');
  assert.equal(formatTime(600), '10:00');
});

test('formatTime treats a missing start as the beginning', () => {
  assert.equal(formatTime(null), '0:00');
});

test('the fallback link opens the video at the start time', () => {
  assert.equal(watchUrl('GzZWSrr5wFI', 30), 'https://www.youtube.com/watch?v=GzZWSrr5wFI&t=30s');
  assert.equal(watchUrl('GzZWSrr5wFI', null), 'https://www.youtube.com/watch?v=GzZWSrr5wFI&t=0s');
});
