// Checks a Recreate task file against its plugin before it can be shown to students. Pure.
// Every message starts with the path of the field it is about.
import { expandKey, compareValue } from './marking.js';
import { SOURCE_IDS, PATTERNS, mulberry32 } from './sources.js';
import { parseSource } from './levels.js';

const COMPONENTS = ['C1', 'C2', 'C3', 'C4'];
const LOOSE = { '%': 15, ms: 10, Hz: 0.5 };
const nonEmpty = v => typeof v === 'string' && v.trim().length > 0;

const paramOf = (plugin, id) => plugin.params.find(p => p.id === id);

function keyIds(plugin, key) {
  const ids = expandKey(plugin, key);
  return ids.every(id => paramOf(plugin, id)) ? ids : null;
}

function valueProblem(param, value) {
  if (param.control === 'menu') return param.options.includes(value) ? null : `'${value}' is not one of Logic's options for ${param.id}`;
  if (param.control === 'button') return typeof value === 'boolean' ? null : `${param.id} must be true or false`;
  if (typeof value !== 'number' || Number.isNaN(value)) return `${param.id} must be a number`;
  if (value < param.min || value > param.max) return `${param.id} ${value} is outside ${param.min}–${param.max}`;
  return null;
}

function isSource(id, pattern) {
  return SOURCE_IDS.includes(id) && (PATTERNS[id] || []).includes(pattern);
}

// Every value a random spec can pick (lists as given; stepped ranges enumerated).
function randomValues(spec) {
  if (Array.isArray(spec)) return spec;
  const values = [];
  for (let v = spec.min; v <= spec.max + 1e-9 && values.length < 500; v += spec.step) values.push(Math.round(v * 1e6) / 1e6);
  return values;
}

function checkLevel(level, i, plugin, err, warn, startState, fileSource) {
  const at = `levels[${i}]`;
  if (!level || typeof level !== 'object') return err(at, 'is missing');
  if (!nonEmpty(level.name)) err(`${at}.name`, 'is empty');
  if (!nonEmpty(level.brief)) err(`${at}.brief`, 'is empty');
  else if (/\d+ ?(ms|BPM)\b/i.test(level.brief)) err(`${at}.brief`, 'must not hard-code a tempo or ms figure (the runner shows the tempo)');

  const set = new Set();
  const possible = new Map(); // control id → every value the mystery can have on this level
  for (const [key, value] of Object.entries(level.target || {})) {
    const ids = keyIds(plugin, key);
    if (!ids) { err(`${at}.target`, `'${key}' is not a ${plugin.name} control`); continue; }
    for (const id of ids) {
      const problem = valueProblem(paramOf(plugin, id), value);
      if (problem) err(`${at}.target`, problem);
      set.add(id);
      possible.set(id, [value]);
    }
  }

  for (const [key, spec] of Object.entries(level.random || {})) {
    if (key === 'bpm') {
      const ok = Array.isArray(spec) && spec.length === 2 && spec.every(Number.isInteger) && spec[0] >= 40 && spec[1] <= 240 && spec[0] <= spec[1];
      if (!ok) err(`${at}.random.bpm`, 'must be [min, max] in whole BPM within 40–240');
      if (fileSource) err(`${at}.random.bpm`, "a task using an audio file can't change tempo");
      continue;
    }
    if (key === 'source') {
      if (!Array.isArray(spec) || !spec.length) err(`${at}.random.source`, "must list 'source:pattern' choices");
      else for (const s of spec) {
        const { id, pattern } = parseSource(s);
        if (!isSource(id, pattern)) err(`${at}.random.source`, `'${s}' is not a known source:pattern`);
      }
      continue;
    }
    const ids = keyIds(plugin, key);
    if (!ids) { err(`${at}.random`, `'${key}' is not a ${plugin.name} control`); continue; }
    const isRange = spec && typeof spec === 'object' && !Array.isArray(spec);
    if (!Array.isArray(spec) && !(isRange && spec.step > 0)) { err(`${at}.random.${key}`, 'must be a list of values or { min, max, step }'); continue; }
    const values = isRange ? [spec.min, spec.max] : spec;
    for (const id of ids) {
      for (const v of values) {
        const problem = valueProblem(paramOf(plugin, id), v);
        if (problem) err(`${at}.random.${key}`, problem);
      }
      set.add(id);
      possible.set(id, randomValues(spec));
    }
  }

  if (level.source && !isSource(level.source.id, level.source.pattern)) err(`${at}.source`, 'is not a known source and pattern');

  const marked = (key, path) => {
    const ids = keyIds(plugin, key);
    if (!ids) { err(path, `'${key}' is not a ${plugin.name} control`); return null; }
    if (!ids.every(id => set.has(id))) { err(path, `'${key}' is marked but the level's target and random never set it`); return null; }
    return ids;
  };

  if (!Array.isArray(level.exact) || level.exact.length < 1 || level.exact.length > 2) err(`${at}.exact`, 'needs 1–2 controls that must match exactly');
  else for (const key of level.exact) marked(key, `${at}.exact`);

  const tolerance = level.tolerance && typeof level.tolerance === 'object' ? level.tolerance : {};
  const tolKeys = Object.keys(tolerance);
  if (tolKeys.length < 1 || tolKeys.length > 2) err(`${at}.tolerance`, 'needs 1–2 controls with a tolerance');
  for (const key of tolKeys) {
    const ids = marked(key, `${at}.tolerance`);
    if (!ids) continue;
    const amount = tolerance[key];
    if (!(typeof amount === 'number' && amount > 0)) { err(`${at}.tolerance`, `'${key}' needs a tolerance above 0`); continue; }
    const unit = paramOf(plugin, ids[0]).unit;
    if (LOOSE[unit] !== undefined && amount > LOOSE[unit]) warn(`${at}.tolerance`, `'${key}' ±${amount} ${unit} may be loose enough to guess`);
  }

  for (const key of level.locked || []) if (!keyIds(plugin, key)) err(`${at}.locked`, `'${key}' is not a ${plugin.name} control`);

  // A marked control must need the student's attention: warn if it is locked, or if the panel's
  // starting value already passes for any mystery this level can pick.
  if (!startState) return;
  const lockedIds = new Set((level.locked || []).flatMap(key => keyIds(plugin, key) || []));
  const freePass = (key, path, amount) => {
    const ids = keyIds(plugin, key);
    if (!ids || !ids.every(id => set.has(id))) return;
    if (ids.some(id => lockedIds.has(id))) return warn(path, `'${key}' is marked but locked, so it always matches`);
    for (const id of ids) {
      const param = paramOf(plugin, id);
      const hit = (possible.get(id) || []).find(v => compareValue(param, startState[id], v, amount).ok);
      if (hit !== undefined) {
        return warn(path, `'${key}' already matches the starting panel (${id} starts at ${startState[id]}, the answer can be ${hit}); set the task's start or move the target`);
      }
    }
  };
  if (Array.isArray(level.exact)) for (const key of level.exact) freePass(key, `${at}.exact`, undefined);
  for (const key of tolKeys) if (typeof tolerance[key] === 'number') freePass(key, `${at}.tolerance`, tolerance[key]);
}

function checkQuestion(q, path, err) {
  if (!q || typeof q !== 'object') return err(path, 'is not a question');
  if (!nonEmpty(q.prompt)) err(path, 'prompt is empty');
  if (!nonEmpty(q.explain)) err(path, 'explain is empty');
  const ok = Array.isArray(q.options) && q.options.length === 4 && q.options.every(nonEmpty) && new Set(q.options).size === 4;
  if (!ok) err(path, 'needs 4 different options, with the right answer first');
}

function checkQuickFire(bank, err) {
  if (!Array.isArray(bank)) return err('quickfire', 'is missing');
  const ids = new Set();
  bank.forEach((entry, i) => {
    const path = `quickfire[${(entry && entry.id) || i}]`;
    if (!entry || !nonEmpty(entry.id)) err(path, 'needs an id');
    else if (ids.has(entry.id)) err(path, 'id is used twice');
    else ids.add(entry.id);
    if (!entry) return;
    if (!([1, 2, 3, 4, 5].includes(entry.level) || entry.level === 'any')) err(path, "level must be 1–5 or 'any'");
    if (typeof entry.make === 'function') {
      [60, 90, 125, 140].forEach((bpm, k) => {
        let q;
        try { q = entry.make({ bpm, rng: mulberry32(k + 1) }); } catch (e) { return err(path, `make() failed at ${bpm} BPM: ${e.message}`); }
        checkQuestion(q, `${path} at ${bpm} BPM`, err);
      });
    } else checkQuestion(entry, path, err);
  });
  for (let level = 1; level <= 5; level++) {
    const n = bank.filter(e => e && e.level === level).length;
    if (n < 5) err('quickfire', `level ${level} has ${n} entries (needs 5)`);
  }
}

function checkReveal(reveal = {}, err) {
  for (const field of ['original', 'logic']) {
    let text = reveal[field];
    if (typeof text === 'function') {
      try { text = text({ bpm: 125 }); } catch (e) { err(`reveal.${field}`, `failed: ${e.message}`); continue; }
    }
    if (!nonEmpty(text)) err(`reveal.${field}`, 'is empty');
  }
  if (!Array.isArray(reveal.sources) || !reveal.sources.some(s => typeof s === 'string' && s.startsWith('https://'))) {
    err('reveal.sources', 'needs at least one https:// link');
  }
}

export function validateTask(task, plugins) {
  const errors = [], warnings = [];
  const err = (path, msg) => { errors.push(`${path}: ${msg}`); };
  const warn = (path, msg) => { warnings.push(`${path}: ${msg}`); };

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(task.id || '')) err('id', 'must be lower-case words joined by dashes');
  if (!['draft', 'live'].includes(task.status)) err('status', "must be 'draft' or 'live'");
  const plugin = plugins[task.plugin];
  if (!plugin) err('plugin', `'${task.plugin}' is not a known plugin`);
  if (!nonEmpty(task.title)) err('title', 'is empty');
  if (!nonEmpty(task.effect)) err('effect', 'is empty');

  const ref = task.reference || {};
  for (const field of ['artist', 'song', 'listenFor']) if (!nonEmpty(ref[field])) err(`reference.${field}`, 'is empty');
  if (!(ref.youtubeId === '' || (typeof ref.youtubeId === 'string' && /^[A-Za-z0-9_-]{11}$/.test(ref.youtubeId)))) {
    err('reference.youtubeId', "must be '' or an 11-character YouTube video id");
  }
  if (!(ref.start === null || (Number.isInteger(ref.start) && ref.start >= 0))) err('reference.start', 'must be null or whole seconds');

  const tag = task.specTag || {};
  if (!Array.isArray(tag.components) || !tag.components.length || !tag.components.every(c => COMPONENTS.includes(c))) {
    err('specTag.components', 'must list one or more of C1, C2, C3, C4');
  }
  if (!nonEmpty(tag.area)) err('specTag.area', 'is empty');
  if (!nonEmpty(tag.topic)) err('specTag.topic', 'is empty');

  const src = task.source || {};
  if (src.kind === 'synth') {
    if (!isSource(src.id, src.pattern)) err('source', `'${src.id}' with pattern '${src.pattern}' is not a known synth source`);
  } else if (src.kind === 'file') {
    if (!nonEmpty(src.url)) err('source.url', 'is empty');
  } else err('source.kind', "must be 'synth' or 'file'");
  if (!(typeof src.bpm === 'number' && src.bpm >= 40 && src.bpm <= 240)) err('source.bpm', 'must be 40–240');

  // The optional task start: where the student's panel begins (plugin defaults otherwise).
  let startState = null;
  if (plugin) {
    startState = plugin.defaults();
    if (task.start !== undefined) {
      if (!task.start || typeof task.start !== 'object' || Array.isArray(task.start)) err('start', 'must be an object of control values');
      else for (const [key, value] of Object.entries(task.start)) {
        const ids = keyIds(plugin, key);
        if (!ids) { err('start', `'${key}' is not a ${plugin.name} control`); continue; }
        for (const id of ids) {
          const problem = valueProblem(paramOf(plugin, id), value);
          if (problem) err('start', problem);
          else startState[id] = value;
        }
      }
    }
  }

  if (!Array.isArray(task.levels) || task.levels.length !== 5) err('levels', 'needs exactly 5 levels');
  else if (plugin) task.levels.forEach((level, i) => checkLevel(level, i, plugin, err, warn, startState, src.kind === 'file'));

  checkReveal(task.reveal, err);
  checkQuickFire(task.quickfire, err);

  const unverified = plugin ? plugin.params.filter(p => p.verified !== true).map(p => p.id) : [];
  if (task.status === 'live') {
    if (!nonEmpty(ref.youtubeId)) errors.push('status live needs reference.youtubeId');
    if (!Number.isInteger(ref.start)) errors.push('status live needs reference.start');
    if (!nonEmpty(task.checked && task.checked.by)) errors.push('status live needs checked.by');
    if (!nonEmpty(task.checked && task.checked.date)) errors.push('status live needs checked.date');
    if (unverified.length) errors.push(`status live needs every ${plugin.name} value checked in Logic (unverified: ${unverified.join(', ')})`);
    const provisional = (plugin && plugin.provisional) || [];
    if (provisional.length) errors.push(`status live needs every ${plugin.name} behaviour confirmed in Logic (provisional: ${provisional.join('; ')})`);
  }
  return { errors, warnings, unverified };
}
