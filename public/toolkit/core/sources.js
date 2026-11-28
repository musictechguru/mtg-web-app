// Dry sources and the click for Recreate tasks, synthesised as plain Float32Arrays.
// Deterministic (seeded) so the Mystery and Yours always hear the same sound. Pure.

export const SOURCE_IDS = ['clean-guitar', 'perc'];
export const PATTERNS = { 'clean-guitar': ['sparse', 'eighths'], perc: ['sparse'] };

const GUITAR_NOTES = [587.33, 440, 369.99, 440]; // D5, A4, F#4, A4

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function loopLength(bpm, bars, sampleRate) {
  return Math.round(((bars * 4 * 60) / bpm) * sampleRate);
}

function beatPositions(pattern, bars) {
  const beats = [];
  if (pattern === 'sparse') for (let b = 0; b < bars; b++) beats.push(b * 4, b * 4 + 2);
  if (pattern === 'eighths') for (let i = 0; i < bars * 8; i++) beats.push(i / 2);
  return beats;
}

// Karplus-Strong pluck, added into `out` at sample `at`, faded out over its last 30%.
function pluck(out, at, freq, seconds, sampleRate, rng) {
  const period = Math.max(2, Math.round(sampleRate / freq));
  const len = Math.min(out.length - at, Math.round(seconds * sampleRate));
  const ring = new Float32Array(period);
  for (let i = 0; i < period; i++) ring[i] = rng() * 2 - 1;
  const fadeStart = Math.round(len * 0.7);
  let idx = 0;
  for (let i = 0; i < len; i++) {
    const next = (idx + 1) % period;
    const v = ring[idx];
    ring[idx] = 0.996 * 0.5 * (ring[idx] + ring[next]);
    idx = next;
    const fade = i < fadeStart ? 1 : 1 - (i - fadeStart) / (len - fadeStart);
    out[at + i] += v * fade;
  }
}

// A 40 ms band-passed noise hit.
function hit(out, at, sampleRate, rng) {
  const len = Math.min(out.length - at, Math.round(0.04 * sampleRate));
  const w0 = (2 * Math.PI * 1800) / sampleRate, alpha = Math.sin(w0) / (2 * 1.2);
  const a0 = 1 + alpha, b0 = alpha / a0, b2 = -alpha / a0, a1 = (-2 * Math.cos(w0)) / a0, a2 = (1 - alpha) / a0;
  const tau = 0.006 * sampleRate;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < len; i++) {
    const x = rng() * 2 - 1;
    const y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    out[at + i] += y * Math.exp(-i / tau);
  }
}

export function renderSource(id, { bpm, pattern = 'sparse', bars = 2, sampleRate = 44100, seed = 1 } = {}) {
  if (!SOURCE_IDS.includes(id)) throw new Error('Unknown source: ' + id);
  if (!PATTERNS[id].includes(pattern)) throw new Error(`Unknown pattern for ${id}: ${pattern}`);
  const length = loopLength(bpm, bars, sampleRate);
  const data = new Float32Array(length);
  const rng = mulberry32(seed);
  const onsets = beatPositions(pattern, bars).map(beat => Math.round(((beat * 60) / bpm) * sampleRate));
  onsets.forEach((at, i) => {
    if (id === 'clean-guitar') pluck(data, at, GUITAR_NOTES[i % GUITAR_NOTES.length], pattern === 'sparse' ? 0.5 : 0.3, sampleRate, rng);
    else hit(data, at, sampleRate, rng);
  });
  let peak = 0;
  for (const v of data) peak = Math.max(peak, Math.abs(v));
  if (peak > 0) for (let i = 0; i < length; i++) data[i] *= 0.7 / peak;
  return { data, onsets, length };
}

export function renderClick({ bpm, bars = 2, sampleRate = 44100 } = {}) {
  const length = loopLength(bpm, bars, sampleRate);
  const click = new Float32Array(length);
  const blip = Math.round(0.05 * sampleRate), tau = (0.05 / Math.log(1000)) * sampleRate;
  for (let beat = 0; beat < bars * 4; beat++) {
    const at = Math.round(((beat * 60) / bpm) * sampleRate);
    const accent = beat % 4 === 0;
    const freq = accent ? 1600 : 1000, gain = accent ? 0.5 : 0.35;
    for (let i = 0; i < blip && at + i < length; i++) {
      click[at + i] = gain * Math.sin((2 * Math.PI * freq * i) / sampleRate) * Math.exp(-i / tau);
    }
  }
  return click;
}
