import test from 'node:test';
import assert from 'node:assert/strict';
import stereoDelay from '../../public/toolkit/plugins/stereo-delay.js';
import plugins from '../../public/toolkit/plugins/index.js';

const byId = id => stereoDelay.params.find(p => p.id === id);

// Copied from docs/logic-plugins/stereo-delay-checklist.md section 1, "Provisional" column.
// When Thor fills in the real Logic values there, update this table and the plugin together.
const PROVISIONAL = {
  'X.delayMs': { min: 0, max: 10000, default: 500 },
  'X.delaySync': { min: 0.0625, max: 4, default: 0.5 }, // 1/64 to 1/1, default 1/8 (in beats)
  'X.note': { default: '1/16' },
  'X.deviation': { min: -50, max: 50, default: 0 },
  'X.lowCut': { min: 10, max: 20000, default: 10 },
  'X.highCut': { min: 10, max: 20000, default: 20000 },
  'X.feedback': { min: 0, max: 100, default: 25 },
  'X.feedbackPhase': { default: false },
  'X.crossfeed': { min: 0, max: 100, default: 0 },
  'X.crossfeedPhase': { default: false },
  'X.outputMix': { min: 0, max: 100, default: 50 },
  'L.input': { default: 'Left' },
  'R.input': { default: 'Right' },
  routing: { default: 'Straight' },
  tempoSync: { default: true },
  stereoLink: { default: true },
};

test('the registry exposes Stereo Delay under its id', () => {
  assert.equal(plugins['stereo-delay'], stereoDelay);
  assert.equal(stereoDelay.name, 'Stereo Delay');
  assert.equal(stereoDelay.menuPath, 'Delay > Stereo Delay');
});

test('every param has an id, label, control, default and a verified flag', () => {
  for (const p of stereoDelay.params) {
    assert.ok(p.id && p.label && p.control, `incomplete param ${JSON.stringify(p)}`);
    assert.ok('default' in p, `${p.id} has no default`);
    assert.equal(typeof p.verified, 'boolean', `${p.id} verified flag`);
  }
});

test('param ids are unique', () => {
  const ids = stereoDelay.params.map(p => p.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('every menu default is one of its options and every number sits inside its range', () => {
  for (const p of stereoDelay.params) {
    if (p.control === 'menu') assert.ok(p.options.includes(p.default), `${p.id} default ${p.default}`);
    if (typeof p.default === 'number') assert.ok(p.default >= p.min && p.default <= p.max, `${p.id} default out of range`);
  }
});

test('every left-channel control has a matching right-channel pair', () => {
  for (const p of stereoDelay.params.filter(x => x.channel === 'left')) {
    const concept = p.id.slice(2);
    assert.deepEqual(stereoDelay.pairs[concept], [`L.${concept}`, `R.${concept}`]);
    assert.ok(byId(`R.${concept}`), `missing R.${concept}`);
  }
});

test('the Input menu uses the options from Apple\'s guide', () => {
  assert.deepEqual(byId('L.input').options, ['Off', 'Left', 'Right', 'L + R', 'L − R']);
});

test('the Routing menu uses the options from Apple\'s guide', () => {
  assert.deepEqual(byId('routing').options, ['Customized', 'Straight', 'Crossfeed', '90/10', '10/90', 'Ping Pong L/R', 'Pan L/R', 'Rotate L/R']);
});

test('min, max and default match the checklist\'s provisional table', () => {
  for (const [key, want] of Object.entries(PROVISIONAL)) {
    const ids = key.startsWith('X.') ? [`L.${key.slice(2)}`, `R.${key.slice(2)}`] : [key];
    for (const id of ids) {
      const p = byId(id);
      assert.ok(p, `missing ${id}`);
      for (const [field, value] of Object.entries(want)) assert.equal(p[field], value, `${id}.${field}`);
    }
  }
});

test('a synced dotted 1/8 at 125 BPM delays by 0.36 s', () => {
  assert.equal(stereoDelay.delaySeconds({ tempoSync: true, 'R.delaySync': 0.75, 'R.deviation': 0 }, 'R', 125), 0.36);
});

test('an unsynced delay uses its ms value', () => {
  assert.equal(stereoDelay.delaySeconds({ tempoSync: false, 'R.delayMs': 523 }, 'R', 125), 0.523);
});

test('Deviation stretches a synced delay by a percentage of the note', () => {
  assert.equal(stereoDelay.delaySeconds({ tempoSync: true, 'L.delaySync': 1, 'L.deviation': 10 }, 'L', 120), 0.55);
});

test('clampLoop scales runaway feedback so neither loop row passes 0.98', () => {
  const [fbL, fbR, cfLR, cfRL] = stereoDelay.clampLoop(1, 1, 1, 1);
  assert.ok(Math.abs(fbL) + Math.abs(cfRL) <= 0.98 + 1e-9);
  assert.ok(Math.abs(fbR) + Math.abs(cfLR) <= 0.98 + 1e-9);
  assert.ok(fbL > 0.4, 'still has feedback after clamping');
});

test('clampLoop keeps a phase flip when scaling', () => {
  const [fbL] = stereoDelay.clampLoop(-1, 0, 0, 1);
  assert.ok(fbL < 0);
});

test('clampLoop leaves safe settings unchanged', () => {
  assert.deepEqual(stereoDelay.clampLoop(0.3, 0.3, 0, 0), [0.3, 0.3, 0, 0]);
});

test('format shows ms, %, Hz, kHz, notes and buttons the way the panel reads them', () => {
  assert.equal(stereoDelay.format('L.delayMs', 360), '360 ms');
  assert.equal(stereoDelay.format('L.feedback', 30), '30 %');
  assert.equal(stereoDelay.format('L.lowCut', 800), '800 Hz');
  assert.equal(stereoDelay.format('L.highCut', 2500), '2.5 kHz');
  assert.equal(stereoDelay.format('R.delaySync', 0.75), '1/8 dotted');
  assert.equal(stereoDelay.format('R.delaySync', 1 / 3), '1/8 triplet');
  assert.equal(stereoDelay.format('L.delaySync', 1.125), '9/32');
  assert.equal(stereoDelay.format('tempoSync', true), 'On');
  assert.equal(stereoDelay.format('routing', 'Straight'), 'Straight');
});

test('describe words each direction the way a student would hear it', () => {
  assert.equal(stereoDelay.describe('L.feedback', 'high'), 'too many repeats');
  assert.equal(stereoDelay.describe('R.delaySync', 'low'), 'too short');
  assert.equal(stereoDelay.describe('L.outputMix', 'high'), 'too loud');
  assert.equal(stereoDelay.describe('R.crossfeed', 'low'), 'too little');
  assert.equal(stereoDelay.describe('L.lowCut', 'high'), 'too high');
});

test('paramLabel names the side of per-channel controls', () => {
  assert.equal(stereoDelay.paramLabel('R.delaySync'), 'Right Delay Time');
  assert.equal(stereoDelay.paramLabel('L.feedback'), 'Left Feedback');
  assert.equal(stereoDelay.paramLabel('tempoSync'), 'Tempo Sync');
  assert.equal(stereoDelay.paramLabel('L.crossfeed'), 'Crossfeed Left to Right');
});

test('normalise picks the coarsest Note grid that fits the synced delay', () => {
  const s = stereoDelay.normalise({ ...stereoDelay.defaults(), tempoSync: true, 'L.delaySync': 1.125, 'R.delaySync': 0.75 });
  assert.equal(s['L.note'], '1/32');
  assert.equal(s['R.note'], '1/16');
  const t = stereoDelay.normalise({ ...stereoDelay.defaults(), tempoSync: true, 'L.delaySync': 1 / 3 });
  assert.equal(t['L.note'], '1/8T');
});

test('outputMixFor turns a wet-to-dry ratio into an Output Mix value', () => {
  assert.equal(stereoDelay.outputMixFor(1), 100);
  assert.equal(stereoDelay.outputMixFor(0.5), 50);
  assert.equal(stereoDelay.outputMixFor(0.7), 70);
});

test('defaults returns every param\'s default value', () => {
  const d = stereoDelay.defaults();
  assert.equal(d['L.feedback'], 25);
  assert.equal(d.tempoSync, true);
  assert.equal(Object.keys(d).length, stereoDelay.params.length);
});

test('Delay Time shows a note value with Tempo Sync on and milliseconds with it off', () => {
  for (const x of ['L', 'R']) {
    assert.deepEqual(byId(`${x}.delaySync`).showWhen, { tempoSync: true });
    assert.deepEqual(byId(`${x}.note`).showWhen, { tempoSync: true });
    assert.deepEqual(byId(`${x}.deviation`).showWhen, { tempoSync: true });
    assert.deepEqual(byId(`${x}.delayMs`).showWhen, { tempoSync: false });
  }
  assert.equal(byId('L.feedback').showWhen, undefined);
});

test('the layout places every param exactly once', () => {
  const placed = stereoDelay.layout.flatMap(s => s.ids);
  assert.equal(new Set(placed).size, placed.length);
  assert.deepEqual([...placed].sort(), stereoDelay.params.map(p => p.id).sort());
});
