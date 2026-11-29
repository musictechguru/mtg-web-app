import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The Studio Trainers must never be removed while the toolkit changes. This file fails if any
// trainer goes missing from the toolkit page (its section, sidebar link or route) or from the
// app's Studio Trainers list, or if a trainer loses one of its modes.
const TRAINERS = ['ear', 'comp', 'gate', 'synth', 'samp', 'fx', 'mix', 'delay', 'freq', 'terms', 'keys'];
// Trainers with a mode switch, and the modes each must keep (Trainer plus its reference mode:
// Sampler, Effects rack, Calculator and Chart).
const MODES = { samp: ['train', 'ref'], fx: ['train', 'ref'], delay: ['train', 'ref'], freq: ['train', 'ref'] };

const root = new URL('../../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');

function routedTrainers(html) {
  const list = html.match(/const tabs=\[([^\]]*)\]/);
  return list ? [...list[1].matchAll(/'([a-z]+)'/g)].map(m => m[1]) : [];
}

function missingFromPage(html) {
  const routed = routedTrainers(html);
  return TRAINERS.filter(id =>
    !html.includes(`<section class="tool" id="t-${id}"`) || !html.includes(`<a href="#${id}">`) || !routed.includes(id));
}

function missingFromApp(app) {
  return TRAINERS.filter(id => !app.includes(`tool: '${id}'`));
}

function missingModes(html) {
  const missing = [];
  for (const [id, modes] of Object.entries(MODES)) {
    const seg = html.match(new RegExp(`<div class="seg mode" data-for="${id}"[^>]*>([\\s\\S]*?)</div>`));
    for (const m of modes) {
      const pane = id + m[0].toUpperCase() + m.slice(1);
      if (!seg || !seg[1].includes(`data-m="${m}"`) || !html.includes(`id="${pane}"`)) missing.push(`${id}:${m}`);
    }
  }
  return missing;
}

test('the toolkit page still has all 11 trainers, each with its section, sidebar link and route', () => {
  assert.deepEqual(missingFromPage(read('public/student-toolkit.html')), []);
});

test("the app's Studio Trainers list still has all 11 trainers", () => {
  assert.deepEqual(missingFromApp(read('src/App.jsx')), []);
});

test('the Sampler, Effects, Delay and Frequency trainers keep both their modes', () => {
  assert.deepEqual(missingModes(read('public/student-toolkit.html')), []);
});

test('npm run build and npm run build:mobile run this check before building, so a deploy fails if a trainer goes', () => {
  const { scripts } = JSON.parse(read('package.json'));
  for (const name of ['build', 'build:mobile']) {
    const steps = scripts[name].split('&&').map(s => s.trim());
    const check = steps.indexOf('node --test tests/toolkit/trainers.test.mjs');
    assert.ok(check >= 0, `"${name}" doesn't run the trainer check`);
    assert.ok(check < steps.indexOf('vite build'), `"${name}" runs the trainer check after vite build`);
  }
});

test('these checks notice a trainer, a route, an app entry or a mode that has gone', () => {
  const html = read('public/student-toolkit.html');
  const app = read('src/App.jsx');
  const reports = (missing, what) => assert.ok(missing.includes(what), `expected "${what}" to be reported missing`);
  reports(missingFromPage(html.replace('<section class="tool" id="t-gate"', '<section class="tool" id="t-gone"')), 'gate');
  reports(missingFromPage(html.replace('<a href="#synth">', '<a>')), 'synth');
  reports(missingFromPage(html.replace(",'keys'];", '];')), 'keys');
  reports(missingFromApp(app.replace(/\s*\{ tool: 'mix'[^}]*\},/, '')), 'mix');
  reports(missingModes(html.replace('<button data-m="ref">Effects rack</button>', '')), 'fx:ref');
  reports(missingModes(html.replace('id="delayRef"', 'id="delayGone"')), 'delay:ref');
});
