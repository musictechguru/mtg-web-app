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

// Note menu (grid resolution when Tempo Sync is on), in beats. Provisional list.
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

function sideParams(x) {
  const { channel } = SIDES[x];
  const p = (concept, rest) => ({ id: `${x}.${concept}`, channel, verified: false, ...rest });
  return [
    p('input', { label: 'Input', control: 'menu', unit: '', options: INPUT_OPTIONS, default: x === 'L' ? 'Left' : 'Right' }),
    p('delaySync', { label: 'Delay Time', control: 'knob', unit: 'beats', min: 0.0625, max: 4, default: 0.5 }),
    p('delayMs', { label: 'Delay Time', control: 'knob', unit: 'ms', min: 0, max: 10000, step: 1, default: 500 }),
    p('note', { label: 'Note', control: 'menu', unit: '', options: GRID.map(g => g.id), default: '1/16' }),
    p('deviation', { label: 'Deviation', control: 'field', unit: '%', min: -50, max: 50, step: 1, default: 0 }),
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

// Provisional: only the options whose effect is clear from Apple's description are modelled.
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
    // Provisional: Deviation is a percentage of the note length.
    return (beatsToMs(settings[`${side}.delaySync`], bpm) * (100 + deviation)) / 100 / 1000;
  }
  return settings[`${side}.delayMs`] / 1000;
}

function outputMixFor(wetToDry) {
  // Provisional law: the wet signal's gain is Output Mix / 100, with the dry at full level.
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

const stereoDelay = {
  id: 'stereo-delay',
  name: 'Stereo Delay',
  menuPath: 'Delay > Stereo Delay',
  logicVersion: '13.0',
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
};

export default stereoDelay;
