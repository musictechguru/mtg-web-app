import test from 'node:test';
import assert from 'node:assert/strict';
import { NOTE_CHIPS } from '../../public/toolkit/panel.js';
import u2 from '../../public/toolkit/tasks/delay-u2-streets.js';
import stereoDelay from '../../public/toolkit/plugins/stereo-delay.js';
import { expandTarget } from '../../public/toolkit/core/levels.js';

const chipBeats = NOTE_CHIPS.map(([beats]) => beats);
const hasChip = beats => chipBeats.some(b => Math.abs(b - beats) < 1e-9);

test('every delay time the U2 task can hide on levels 1–3 and 5 has a note chip', () => {
  // Level 4's 9/32 is reached through the Note grid, which its hint explains.
  for (const index of [0, 1, 2, 4]) {
    const level = u2.levels[index];
    const fixed = Object.entries(expandTarget(stereoDelay, level.target))
      .filter(([id]) => id.endsWith('.delaySync')).map(([, v]) => v);
    const random = (level.random && level.random.delaySync) || [];
    for (const beats of [...fixed, ...random]) assert.ok(hasChip(beats), `level ${index + 1}: no chip for ${beats} beats`);
  }
});

test('the triplet chips are there for the 1/8 and 1/4 triplets', () => {
  assert.ok(hasChip(1 / 3), '1/8T');
  assert.ok(hasChip(2 / 3), '1/4T');
});
