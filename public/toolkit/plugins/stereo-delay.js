// Logic Pro 13 Stereo Delay: control definitions, maths and (later) the sound engine.
// Names and menu options come from Apple's Logic Pro 13 guide. Ranges, defaults and the
// sound laws are PROVISIONAL (see docs/logic-plugins/stereo-delay-checklist.md) and every
// param is verified:false until Thor confirms them in Logic. The task checker refuses to
// put a task live while any param is unverified.
// Pure at import time: no browser globals are touched until createEngine() is called.
import { beatsToMs, noteByBeats } from '../core/music.js';

const SIDES = { L: { channel: 'left', name: 'Left' }, R: { channel: 'right', name: 'Right' } };

const INPUT_OPTIONS = ['Off', 'Left', 'Right', 'L + R', 'L − R'];
const ROUTING_OPTIONS = ['Customized', 'Straight', 'Crossfeed', '90/10', '10/90', 'Ping Pong L/R', 'Pan L/R', 'Rotate L/R'];

// Note menu (grid resolution when Tempo Sync is on), in beats. PROVISIONAL: the real option list.
const GRID = [
  { id: '1/1', beats: 4 },
  { id: '1/2', beats: 2 },
  { id: '1/2T', beats: 4 / 3 },
  { id: '1/4', beats: 1 },
  { id: '1/4T', beats: 2 / 3 },
  { id: '1/8', beats: 0.5 },
  { id: '1/8T', beats: 1 / 3 },
  { id: '1/16', beats: 0.25 },
  { id: '1/16T', beats: 1 / 6 },
  { id: '1/32', beats: 0.125 },
  { id: '1/32T', beats: 1 / 12 },
  { id: '1/64', beats: 0.0625 },
];

// The panel shows a control only while its showWhen settings match (one Delay Time knob in Logic).
const SYNCED = Object.freeze({ tempoSync: true });
const FREE = Object.freeze({ tempoSync: false });

function sideParams(x) {
  const { channel } = SIDES[x];
  const p = (concept, rest) => ({ id: `${x}.${concept}`, channel, verified: false, ...rest });
  return [
    p('input', { label: 'Input', control: 'menu', unit: '', options: INPUT_OPTIONS, default: x === 'L' ? 'Left' : 'Right' }),
    p('delaySync', { label: 'Delay Time', control: 'knob', unit: 'beats', min: 0.0625, max: 4, default: 0.5, showWhen: SYNCED }),
    p('delayMs', { label: 'Delay Time', control: 'knob', unit: 'ms', min: 0, max: 10000, step: 1, default: 500, showWhen: FREE }),
    p('note', { label: 'Note', control: 'menu', unit: '', options: GRID.map(g => g.id), default: '1/16', showWhen: SYNCED }),
    p('deviation', { label: 'Deviation', control: 'field', unit: '%', min: -50, max: 50, step: 1, default: 0, showWhen: SYNCED }),
    p('lowCut', { label: 'Low Cut', control: 'slider', unit: 'Hz', min: 10, max: 20000, default: 10 }),
    p('highCut', { label: 'High Cut', control: 'slider', unit: 'Hz', min: 10, max: 20000, default: 20000 }),
    p('feedback', { label: 'Feedback', control: 'knob', unit: '%', min: 0, max: 100, step: 1, default: 25 }),
    p('feedbackPhase', { label: 'Feedback Phase', control: 'button', unit: '', default: false }),
    p('crossfeed', { label: x === 'L' ? 'Crossfeed Left to Right' : 'Crossfeed Right to Left', control: 'knob', unit: '%', min: 0, max: 100, step: 1, default: 0 }),
    p('crossfeedPhase', { label: 'Crossfeed Phase', control: 'button', unit: '', default: false }),
    p('outputMix', { label: 'Output Mix', control: 'slider', unit: '%', min: 0, max: 100, step: 1, default: 50 }),
  ];
}

const GLOBAL_PARAMS = [
  { id: 'routing', channel: null, label: 'Routing', control: 'menu', unit: '', options: ROUTING_OPTIONS, default: 'Straight', verified: false },
  { id: 'tempoSync', channel: null, label: 'Tempo Sync', control: 'button', unit: '', default: true, verified: false },
  { id: 'stereoLink', channel: null, label: 'Stereo Link', control: 'button', unit: '', default: true, verified: false },
];

const params = [...GLOBAL_PARAMS, ...sideParams('L'), ...sideParams('R')];
const paramMap = Object.fromEntries(params.map(p => [p.id, p]));

const pairs = Object.fromEntries(
  sideParams('L').map(p => {
    const concept = p.id.slice(2);
    return [concept, [`L.${concept}`, `R.${concept}`]];
  })
);

const sideIds = x => sideParams(x).filter(p => p.id.slice(2) !== 'outputMix').map(p => p.id);
const layout = [
  { title: 'Left channel', ids: sideIds('L') },
  { title: 'Right channel', ids: sideIds('R') },
  { title: 'Global and Output Mix', ids: ['routing', 'tempoSync', 'stereoLink', 'L.outputMix', 'R.outputMix'] },
];

// PROVISIONAL: only the options whose effect is clear from Apple's description are modelled.
const routingPresets = {
  Straight: { 'L.input': 'Left', 'R.input': 'Right', 'L.crossfeed': 0, 'R.crossfeed': 0 },
  Crossfeed: { 'L.input': 'Left', 'R.input': 'Right', 'L.crossfeed': 50, 'R.crossfeed': 50 },
  'Ping Pong L/R': { 'L.input': 'L + R', 'R.input': 'Off', 'L.feedback': 0, 'R.feedback': 0, 'L.crossfeed': 50, 'R.crossfeed': 50 },
};

function defaults() {
  return Object.fromEntries(params.map(p => [p.id, p.default]));
}

function concept(id) {
  return /^[LR]\./.test(id) ? id.slice(2) : id;
}

function paramLabel(id) {
  const p = paramMap[id];
  if (!p) return id;
  if (!p.channel || concept(id) === 'crossfeed') return p.label;
  return `${SIDES[id[0]].name} ${p.label}`;
}

const DENOMINATORS = [1, 2, 4, 8, 16, 32, 64, 3, 6, 12, 24, 48, 96];

// PROVISIONAL: Logic's display text for a synced Delay Time ("1/8 dotted" here).
function formatBeats(beats) {
  const note = noteByBeats(beats);
  if (note) {
    if (note.id.endsWith('.')) return `${note.id.slice(0, -1)} dotted`;
    if (note.id.endsWith('T')) return `${note.id.slice(0, -1)} triplet`;
    return note.id;
  }
  const whole = beats / 4;
  for (const d of DENOMINATORS) {
    const n = whole * d;
    if (Math.abs(n - Math.round(n)) <= 1e-6) return `${Math.round(n)}/${d}`;
  }
  return `${+beats.toFixed(3)} beats`;
}

function format(id, value) {
  const p = paramMap[id];
  if (!p) return String(value);
  if (p.control === 'button') return value ? 'On' : 'Off';
  if (p.control === 'menu') return String(value);
  if (p.unit === 'beats') return formatBeats(value);
  if (p.unit === 'ms') return `${Math.round(value)} ms`;
  if (p.unit === '%') return `${Math.round(value)} %`;
  if (p.unit === 'Hz') return value < 1000 ? `${Math.round(value)} Hz` : `${+(value / 1000).toFixed(1)} kHz`;
  return String(value);
}

const WORDS = {
  delaySync: ['too long', 'too short'],
  delayMs: ['too long', 'too short'],
  feedback: ['too many repeats', 'too few repeats'],
  outputMix: ['too loud', 'too quiet'],
  crossfeed: ['too much', 'too little'],
};

function describe(id, direction) {
  const [high, low] = WORDS[concept(id)] || ['too high', 'too low'];
  return direction === 'high' ? high : low;
}

function delaySeconds(settings, side, bpm) {
  if (settings.tempoSync) {
    const deviation = settings[`${side}.deviation`] || 0;
    // PROVISIONAL: Deviation is a percentage of the note length.
    return (beatsToMs(settings[`${side}.delaySync`], bpm) * (100 + deviation)) / 100 / 1000;
  }
  return settings[`${side}.delayMs`] / 1000;
}

function outputMixFor(wetToDry) {
  // PROVISIONAL law: the wet signal's gain is Output Mix / 100, with the dry at full level.
  const p = paramMap['L.outputMix'];
  return Math.min(p.max, Math.max(p.min, Math.round(wetToDry * 100 / p.step) * p.step));
}

function normalise(settings) {
  const out = { ...settings };
  if (!out.tempoSync) return out;
  const coarseFirst = [...GRID].sort((a, b) => b.beats - a.beats);
  for (const x of ['L', 'R']) {
    const beats = out[`${x}.delaySync`];
    const grid = coarseFirst.find(g => {
      const n = beats / g.beats;
      return Math.abs(n - Math.round(n)) <= 1e-6 && Math.round(n) >= 1;
    });
    if (grid) out[`${x}.note`] = grid.id;
  }
  return out;
}

function clampLoop(fbL, fbR, cfLR, cfRL) {
  const worst = Math.max(Math.abs(fbL) + Math.abs(cfRL), Math.abs(fbR) + Math.abs(cfLR));
  if (worst <= 0.98) return [fbL, fbR, cfLR, cfRL];
  const k = 0.98 / worst;
  return [fbL * k, fbR * k, cfLR * k, cfRL * k];
}

// PROVISIONAL Input menu law: how much of the left and right input each side's delay hears.
const INPUT_GAINS = {
  Off: [0, 0],
  Left: [1, 0],
  Right: [0, 1],
  'L + R': [0.5, 0.5],
  'L − R': [0.5, -0.5],
};

// Output safety: unchanged up to |x| = 0.8, then a smooth curve that never passes ±1.
const LIMIT_RANGE = 4;
function limiterCurve(points = 4097) {
  const curve = new Float32Array(points);
  for (let i = 0; i < points; i++) {
    const x = ((i / (points - 1)) * 2 - 1) * LIMIT_RANGE;
    const a = Math.abs(x);
    curve[i] = a <= 0.8 ? x : Math.sign(x) * (0.8 + 0.2 * Math.tanh((a - 0.8) / 0.2));
  }
  return curve;
}

// Browsers can add a render block of latency to every pass round a feedback loop (Chrome adds
// 128 frames), which would make each repeat late. Measure it once per sample rate so the loop's
// delay can be shortened by exactly that much.
const loopLatencyCache = {};
async function loopLatencyFrames(sampleRate) {
  if (sampleRate in loopLatencyCache) return loopLatencyCache[sampleRate];
  const Offline = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  const frames = 8192, period = 1024;
  const ctx = new Offline(1, frames, sampleRate);
  const buf = ctx.createBuffer(1, frames, sampleRate);
  buf.getChannelData(0)[0] = 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const sum = ctx.createGain(), delay = ctx.createDelay(1), fb = ctx.createGain();
  delay.delayTime.value = period / sampleRate;
  fb.gain.value = 0.5;
  src.connect(sum).connect(delay).connect(fb).connect(sum);
  delay.connect(ctx.destination);
  src.start(0);
  const d = (await ctx.startRendering()).getChannelData(0);
  const firstPeakAfter = from => {
    for (let i = from; i < d.length; i++) if (Math.abs(d[i]) > 0.1) return i;
    return -1;
  };
  const first = firstPeakAfter(period - 8);
  const second = firstPeakAfter(first + 8);
  const extra = first >= 0 && second >= 0 ? Math.max(0, second - first - period) : 0;
  loopLatencyCache[sampleRate] = extra;
  return extra;
}

async function createEngine(ctx, opts = {}) {
  const maxDelayMs = paramMap['L.delayMs'].max; // PROVISIONAL: the longest Delay Time
  const maxDelaySeconds = opts.maxDelaySeconds || Math.max(6.1, maxDelayMs / 1000 + 0.1);
  const nyquist = ctx.sampleRate / 2;
  const loopExtra = (opts.loopLatencyFrames ?? (await loopLatencyFrames(ctx.sampleRate))) / ctx.sampleRate;
  const minLoopDelay = 128 / ctx.sampleRate;

  const input = ctx.createGain();
  input.channelCount = 2;
  input.channelCountMode = 'explicit';
  input.channelInterpretation = 'speakers';
  const splitter = ctx.createChannelSplitter(2);
  input.connect(splitter);

  const dry = ctx.createGain(); // PROVISIONAL: the dry signal passes at full level
  const mixBus = ctx.createGain();
  mixBus.channelCount = 2;
  mixBus.channelCountMode = 'explicit';
  input.connect(dry).connect(mixBus);

  const merger = ctx.createChannelMerger(2);
  merger.connect(mixBus);

  const pre = ctx.createGain();
  pre.gain.value = 1 / LIMIT_RANGE;
  const shaper = ctx.createWaveShaper();
  shaper.curve = limiterCurve();
  mixBus.connect(pre).connect(shaper);
  const output = shaper;

  // Each side: the first echo comes from `first` (outside any loop, so it is exact). Repeats
  // circulate through `loopDelay`, shortened by the measured loop latency. Both feed the cut
  // filters, so every repeat is filtered once more than the one before.
  const side = {};
  for (const [x, index] of [['L', 0], ['R', 1]]) {
    const fromL = ctx.createGain(), fromR = ctx.createGain(), inSum = ctx.createGain();
    splitter.connect(fromL, 0);
    splitter.connect(fromR, 1);
    fromL.connect(inSum);
    fromR.connect(inSum);
    const first = ctx.createDelay(maxDelaySeconds);
    const loopIn = ctx.createGain();
    const loopDelay = ctx.createDelay(maxDelaySeconds);
    const tapSum = ctx.createGain();
    const lowCut = ctx.createBiquadFilter();
    lowCut.type = 'highpass';
    lowCut.Q.value = Math.SQRT1_2;
    const highCut = ctx.createBiquadFilter();
    highCut.type = 'lowpass';
    highCut.Q.value = Math.SQRT1_2;
    const feedback = ctx.createGain(), crossfeed = ctx.createGain(), mix = ctx.createGain();
    inSum.connect(first).connect(tapSum);
    loopIn.connect(loopDelay).connect(tapSum);
    tapSum.connect(lowCut).connect(highCut); // PROVISIONAL: cuts inside the loop, 12 dB/octave
    highCut.connect(feedback).connect(loopIn);
    highCut.connect(mix).connect(merger, 0, index);
    highCut.connect(crossfeed);
    side[x] = { fromL, fromR, inSum, first, loopIn, loopDelay, tapSum, lowCut, highCut, feedback, crossfeed, mix };
  }
  side.L.crossfeed.connect(side.R.loopIn);
  side.R.crossfeed.connect(side.L.loopIn);

  const nodes = [input, splitter, dry, mixBus, merger, pre, shaper,
    ...Object.values(side).flatMap(s => Object.values(s))];
  let primed = false;

  function apply(param, value) {
    if (!Number.isFinite(value)) return; // a broken value keeps the last good one
    if (primed) param.setTargetAtTime(value, ctx.currentTime, 0.02);
    else param.value = value;
  }

  function set(settings, bpm) {
    const s = { ...defaults(), ...settings };
    // PROVISIONAL law: Feedback and Crossfeed set a gain of value / 100 per pass.
    const signed = (x, concept, phase) => (s[`${x}.${concept}`] / 100) * (s[`${x}.${phase}`] ? -1 : 1);
    const [fbL, fbR, cfLR, cfRL] = clampLoop(
      signed('L', 'feedback', 'feedbackPhase'),
      signed('R', 'feedback', 'feedbackPhase'),
      signed('L', 'crossfeed', 'crossfeedPhase'),
      signed('R', 'crossfeed', 'crossfeedPhase')
    );
    const loop = { L: [fbL, cfLR], R: [fbR, cfRL] };
    for (const x of ['L', 'R']) {
      const n = side[x];
      const [gainL, gainR] = INPUT_GAINS[s[`${x}.input`]] || INPUT_GAINS.Off;
      apply(n.fromL.gain, gainL);
      apply(n.fromR.gain, gainR);
      const seconds = Math.min(maxDelaySeconds - 0.01, Math.max(0, delaySeconds(s, x, bpm)));
      apply(n.first.delayTime, seconds);
      apply(n.loopDelay.delayTime, Math.max(minLoopDelay, seconds - loopExtra));
      const lowCutParam = paramMap[`${x}.lowCut`], highCutParam = paramMap[`${x}.highCut`];
      // PROVISIONAL: a cut at its end stop is off, so the filter passes everything.
      apply(n.lowCut.frequency, s[`${x}.lowCut`] <= lowCutParam.min ? 0 : s[`${x}.lowCut`]);
      apply(n.highCut.frequency, s[`${x}.highCut`] >= highCutParam.max ? nyquist : Math.min(nyquist, s[`${x}.highCut`]));
      apply(n.feedback.gain, loop[x][0]);
      apply(n.crossfeed.gain, loop[x][1]);
      apply(n.mix.gain, s[`${x}.outputMix`] / 100); // PROVISIONAL Output Mix law
    }
    primed = true;
  }

  function dispose() {
    for (const node of nodes) {
      try { node.disconnect(); } catch { /* already disconnected */ }
    }
  }

  // mixInput: sounds that should share the output limiter but skip the effect (the click).
  return { input, mixInput: mixBus, output, set, dispose };
}

// Behaviours still waiting on docs/logic-plugins/stereo-delay-checklist.md. While this list is
// not empty, the task checker refuses to let a Stereo Delay task go live. Each item is marked
// "PROVISIONAL" where it is used in this file or in panel.js. Remove an item once Thor confirms it.
const provisional = [
  'Note menu options and how a synced Delay Time is displayed',
  'Deviation unit and range',
  'what ÷2 and ×2 do with Tempo Sync on',
  'what each Routing option sets (90/10, 10/90, Pan L/R and Rotate L/R are not modelled)',
  'what Stereo Link does when the sides differ',
  'the Input menu levels for L + R and L − R',
  'the Output Mix law (wet level against the dry)',
  'the Feedback and Crossfeed laws',
  'the dry level',
  'where Low and High Cut sit, their slope, and whether they switch off at their end stops',
  'the longest Delay Time',
];

const stereoDelay = {
  id: 'stereo-delay',
  name: 'Stereo Delay',
  menuPath: 'Delay > Stereo Delay',
  logicVersion: '13.0',
  provisional,
  params,
  pairs,
  layout,
  grid: GRID,
  routingPresets,
  defaults,
  paramLabel,
  format,
  describe,
  delaySeconds,
  outputMixFor,
  normalise,
  clampLoop,
  createEngine,
};

export default stereoDelay;
