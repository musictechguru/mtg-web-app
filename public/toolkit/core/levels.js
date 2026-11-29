// Turns a task level (with its random choices) into one concrete mystery. Pure.
import { expandKey } from './marking.js';

export function pickValue(spec, rng) {
  if (Array.isArray(spec)) return spec[Math.floor(rng() * spec.length)];
  if (spec && typeof spec === 'object') {
    const steps = Math.floor((spec.max - spec.min) / spec.step + 1e-9);
    return spec.min + Math.floor(rng() * (steps + 1)) * spec.step;
  }
  return spec;
}

export function parseSource(text) {
  const [id, pattern = 'sparse'] = String(text).split(':');
  return { kind: 'synth', id, pattern };
}

export function expandTarget(plugin, target = {}) {
  const out = {};
  for (const [key, value] of Object.entries(target)) for (const id of expandKey(plugin, key)) out[id] = value;
  return out;
}

// Where the student's panel starts on a level: the plugin defaults, then the task's optional
// `start` (which keeps marked controls away from the answers), then the level's locked values.
export function startSettings(task, plugin, resolved) {
  const settings = { ...plugin.defaults(), ...expandTarget(plugin, task.start) };
  for (const key of resolved.locked) for (const id of expandKey(plugin, key)) settings[id] = resolved.target[id];
  return settings;
}

export function resolveLevel(task, index, plugin, rng = Math.random) {
  const level = task.levels[index];
  const random = level.random || {};
  const target = { ...plugin.defaults(), ...expandTarget(plugin, level.target) };

  for (const [key, spec] of Object.entries(random)) {
    if (key === 'bpm' || key === 'source') continue;
    const ids = expandKey(plugin, key);
    if (target.stereoLink === false) {
      for (const id of ids) target[id] = pickValue(spec, rng);
    } else {
      const value = pickValue(spec, rng);
      for (const id of ids) target[id] = value;
    }
  }

  let bpm = task.source.bpm;
  if (random.bpm) {
    const [min, max] = random.bpm;
    bpm = min + Math.floor(rng() * (max - min + 1));
  }

  // The dry sound: one of Thor's audio files (at its own tempo) or a synth source.
  let source = task.source.kind === 'file'
    ? { kind: 'file', url: task.source.url }
    : { kind: 'synth', id: task.source.id, pattern: task.source.pattern };
  if (level.source) source = { kind: 'synth', ...level.source };
  else if (random.source) source = parseSource(pickValue(random.source, rng));

  return {
    name: level.name,
    brief: level.brief,
    bpm,
    source,
    target: plugin.normalise ? plugin.normalise(target) : target,
    exact: level.exact || [],
    tolerance: level.tolerance || {},
    locked: level.locked || [],
    hint: level.hint,
  };
}
