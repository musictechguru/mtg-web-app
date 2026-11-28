// Marks a student's plugin settings against a level's hidden target. Pure.
import { octaves } from './music.js';

const EPS = 1e-6;

export function expandKey(plugin, key) {
  return (plugin.pairs && plugin.pairs[key]) || [key];
}

export function compareValue(param, yours, target, tolerance) {
  const numeric = typeof yours === 'number' && typeof target === 'number';
  let ok;
  if (tolerance === undefined) {
    ok = numeric ? Math.abs(yours - target) <= EPS : yours === target;
  } else if (!numeric) {
    ok = yours === target;
  } else if (param && param.unit === 'Hz') {
    ok = octaves(yours, target) <= tolerance + EPS;
  } else {
    ok = Math.abs(yours - target) <= tolerance + EPS;
  }
  if (ok || !numeric) return { ok, direction: null };
  return { ok, direction: yours > target ? 'high' : 'low' };
}

function paramById(plugin, id) {
  return (plugin.params || []).find(p => p.id === id) || {};
}

function row(plugin, id, kind, settings, target, tolerance) {
  const { ok, direction } = compareValue(paramById(plugin, id), settings[id], target[id], tolerance);
  return {
    id,
    label: plugin.paramLabel(id),
    kind,
    ok,
    direction,
    yours: plugin.format(id, settings[id]),
    target: plugin.format(id, target[id]),
  };
}

export function markAttempt(plugin, level, settings) {
  const rows = [];
  for (const key of level.exact || []) {
    for (const id of expandKey(plugin, key)) rows.push(row(plugin, id, 'exact', settings, level.target));
  }
  for (const [key, amount] of Object.entries(level.tolerance || {})) {
    for (const id of expandKey(plugin, key)) rows.push(row(plugin, id, 'tolerance', settings, level.target, amount));
  }
  return { pass: rows.every(r => r.ok), rows };
}

export function hintLines(plugin, rows) {
  return rows
    .filter(r => !r.ok)
    .map(r => `${r.label}: ${r.direction ? plugin.describe(r.id, r.direction) : 'not the same setting'}`);
}
