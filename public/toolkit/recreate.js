// Effects trainer: "Recreate the sound". Hear the effect on a famous record, then match a hidden
// Logic plugin setting on a dry sound. Five levels per task, hints after two misses, a reveal and
// a Quick-Fire 5 after each pass. Progress stays on the device (see core/progress.js).
import defaultTasks from './tasks/index.js';
import defaultPlugins from './plugins/index.js';
import { visibleTasks } from './core/visibility.js';
import { createProgress } from './core/progress.js';
import { resolveLevel, startSettings } from './core/levels.js';
import { expandKey, markAttempt, hintLines } from './core/marking.js';
import { drawQuickFire } from './core/quickfire.js';
import { renderClick } from './core/sources.js';
import { loadSource, connectPlayback } from './playback.js';
import { renderPanel } from './panel.js';
import { mountQuickFire } from './quickfire.js';
import { mountYouTube } from './youtube.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const LEVELS = 5;

const specLine = tag => `Edexcel ${tag.components.join(' & ')} · ${tag.topic}`;
const textOf = (value, bpm) => (typeof value === 'function' ? value({ bpm }) : value);

export function initRecreate(root, api, deps = {}) {
  const tasks = deps.tasks || defaultTasks;
  const plugins = deps.plugins || defaultPlugins;
  const loc = deps.location || window.location;
  const progress = createProgress(api.store);
  const buffers = new Map();
  let view = null, yt = null, qf = null, ytStarting = false;

  // Leaving or starting other sound pauses the clip; leaving cancels a running Quick-Fire.
  let stopCount = 0; // bumped by every stop, so a Play that was still loading can tell it was cancelled
  api.onStopAll(() => {
    stopCount++;
    if (yt && !ytStarting) yt.pause();
  });
  window.addEventListener('hashchange', cancelQuickFire);
  document.querySelectorAll('.seg.mode[data-for="fx"] button').forEach(b => b.addEventListener('click', cancelQuickFire));

  function cancelQuickFire() {
    if (!qf) return;
    qf.cancel();
    qf = null;
    const again = root.querySelector('.rec-qf-again');
    if (again) again.hidden = false;
  }

  // Leaving a task view stops its sound, clip and Quick-Fire. With no task open there is nothing
  // of ours playing, so other tools' sound is left alone.
  function cleanup() {
    if (!view) return;
    api.stopAll();
    cancelQuickFire();
    if (yt) { yt.destroy(); yt = null; }
    view = null;
  }

  // Show the Effects modes in one go, without stopping other tools' sound.
  function selectMode(mode) {
    const seg = document.querySelector('.seg.mode[data-for="fx"]');
    if (!seg) return;
    seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
    const panes = { rec: 'fxRec', train: 'fxTrain', ref: 'fxRef' };
    for (const [m, paneId] of Object.entries(panes)) {
      const pane = document.getElementById(paneId);
      if (pane) pane.hidden = m !== mode;
    }
  }

  // Recreate only appears when a visitor has a task to see: drafts stay hidden on the live site,
  // so until a task is live the trainer keeps opening on Trainer.
  function showMode() {
    const seg = document.querySelector('.seg.mode[data-for="fx"]');
    const recButton = seg && seg.querySelector('[data-m="rec"]');
    const lead = document.getElementById('fxRecLead');
    const current = seg && seg.querySelector('.on') && seg.querySelector('.on').dataset.m;
    const any = visibleTasks(tasks, loc, plugins).length > 0;
    if (recButton) recButton.hidden = !any;
    if (lead) lead.hidden = !any;
    if (any && current === 'train') selectMode('rec');
    if (!any && current === 'rec') selectMode('train');
  }

  // ---------- Task list ----------
  function showList() {
    cleanup();
    const list = visibleTasks(tasks, loc, plugins);
    root.innerHTML = `<div class="rec-list">${list.length ? list.map(cardHtml).join('') : '<p class="small">No tasks yet.</p>'}</div>`;
    root.querySelectorAll('[data-task]').forEach(b => b.addEventListener('click', () => openTask(b.dataset.task)));
  }

  function cardHtml(task) {
    const plugin = plugins[task.plugin];
    const level = progress.unlockedLevel(task.id);
    return `<article class="card rec-task">
      <div class="row" style="justify-content:space-between;gap:8px">
        <h3>${esc(task.title)}${task.status === 'draft' ? ' <span class="badge">Draft</span>' : ''}</h3>
        <span class="small">Level ${level} of ${LEVELS}</span>
      </div>
      <div class="rec-ref">${esc(task.reference.artist)} – ${esc(task.reference.song)}</div>
      <div class="small">${esc(task.effect)} · Logic ${esc(plugin ? plugin.name : task.plugin)} · ${esc(specLine(task.specTag))}</div>
      <div class="row" style="margin-top:10px"><button class="pri" data-task="${esc(task.id)}">${level > 1 ? 'Carry on' : 'Start'}</button></div>
    </article>`;
  }

  // ---------- One task ----------
  function openTask(id) {
    cleanup();
    const task = tasks.find(t => t.id === id);
    const plugin = plugins[task.plugin];
    const ref = task.reference;
    view = { task, plugin, level: 1, resolved: null, misses: 0, hearing: 'yours', click: true, engine: null, playback: null, starting: false };

    root.innerHTML = `<div class="rec-view">
      <button class="rec-back">← All tasks</button>
      <header class="rec-head">
        <h3>${esc(task.title)}${task.status === 'draft' ? ' <span class="badge">Draft</span>' : ''}</h3>
        <div class="rec-ref">${esc(ref.artist)} – ${esc(ref.song)}${ref.year ? ` (${ref.year})` : ''}</div>
        <div class="small">${esc(specLine(task.specTag))} · ${esc(task.specTag.area)}</div>
      </header>
      <div class="rec-levels" role="group" aria-label="Levels">${Array.from({ length: LEVELS }, (_, i) => `<button class="tg" data-level="${i + 1}">Level ${i + 1}</button>`).join('')}</div>
      <section class="card rec-step">
        <h4>① Hear it</h4>
        <div class="rec-clip"></div>
        <p class="small rec-listen">${esc(ref.listenFor)}</p>
      </section>
      <section class="card rec-step">
        <h4>② Match it: <span class="rec-level-name"></span></h4>
        <p class="rec-brief"></p>
        <div class="row rec-transport">
          <button class="pri rec-play">Play</button>
          <div class="rec-ab"><span class="small">Hearing:</span><div class="seg" role="group" aria-label="What you hear"><button data-h="mystery">Mystery</button><button data-h="yours" class="on">Yours</button></div></div>
          <button class="tg on rec-click" aria-pressed="true">Click: On</button>
          <span class="small rec-bpm"></span>
          <button class="rec-new" hidden>New mystery</button>
        </div>
        ${IOS ? '<p class="small rec-ios">No sound? Turn off the silent switch on your iPhone or iPad.</p>' : ''}
        <div class="rec-panel-host"></div>
        <div class="row" style="margin-top:12px"><button class="pri rec-submit">Submit</button><span class="small rec-attempt"></span></div>
        <div class="msg rec-msg" aria-live="polite"></div>
        <div class="rec-result"></div>
      </section>
    </div>`;

    const $ = sel => root.querySelector(sel);
    $('.rec-back').addEventListener('click', showList);
    root.querySelectorAll('[data-level]').forEach(b => b.addEventListener('click', () => loadLevel(Number(b.dataset.level))));
    $('.rec-play').addEventListener('click', togglePlay);
    root.querySelectorAll('[data-h]').forEach(b => b.addEventListener('click', () => setHearing(b.dataset.h)));
    $('.rec-click').addEventListener('click', toggleClick);
    $('.rec-new').addEventListener('click', () => loadLevel(view.level));
    $('.rec-submit').addEventListener('click', submit);

    yt = mountYouTube($('.rec-clip'), {
      id: ref.youtubeId, start: ref.start, artist: ref.artist, song: ref.song,
      onPlay: () => { ytStarting = true; api.stopAll(); ytStarting = false; },
    });
    view.panel = renderPanel($('.rec-panel-host'), plugin, {
      settings: plugin.defaults(),
      bpm: task.source.bpm,
      onChange: settings => {
        if (view.hearing !== 'yours') setHearing('yours');
        else if (view.engine) view.engine.set(settings, view.resolved.bpm);
      },
    });
    loadLevel(progress.unlockedLevel(id));
  }

  function lockedIds(resolved) {
    return resolved.locked.flatMap(key => expandKey(view.plugin, key));
  }

  function loadLevel(n) {
    api.stopAll();
    cancelQuickFire();
    const { task, plugin } = view;
    const unlocked = progress.unlockedLevel(task.id);
    view.level = Math.max(1, Math.min(n, unlocked));
    view.misses = 0;
    view.attempts = 0;
    view.resolved = resolveLevel(task, view.level - 1, plugin);
    const r = view.resolved, locks = lockedIds(r);
    const start = startSettings(task, plugin, r);
    view.panel.setLocked(locks);
    view.panel.set(start);
    view.panel.setBpm(r.bpm);
    setHearing('yours');

    const $ = sel => root.querySelector(sel);
    root.querySelectorAll('[data-level]').forEach(b => {
      const level = Number(b.dataset.level);
      b.disabled = level > unlocked;
      b.classList.toggle('on', level === view.level);
      b.setAttribute('aria-pressed', String(level === view.level));
      b.title = level > unlocked ? 'Pass the level before to unlock this one' : '';
    });
    $('.rec-level-name').textContent = `Level ${view.level}. ${r.name}`;
    $('.rec-brief').textContent = r.brief;
    $('.rec-bpm').textContent = `${r.bpm} BPM`;
    $('.rec-new').hidden = !task.levels[view.level - 1].random;
    $('.rec-attempt').textContent = '';
    $('.rec-msg').textContent = '';
    $('.rec-result').innerHTML = '';
  }

  function clickBuffer(ctx, bpm) {
    const key = `click:${bpm}`;
    if (!buffers.has(key)) {
      const data = renderClick({ bpm, sampleRate: ctx.sampleRate });
      const buf = ctx.createBuffer(1, data.length, ctx.sampleRate);
      buf.copyToChannel(data, 0);
      buffers.set(key, buf);
    }
    return buffers.get(key);
  }

  async function togglePlay() {
    const ctx = api.ac(); // first, inside the tap, so iPhones and iPads unlock audio
    if (api.isPlaying('fxrec')) { api.stopAll(); return; }
    if (view.starting) return;
    const current = view, r = view.resolved, stopsBefore = stopCount;
    const playButton = root.querySelector('.rec-play');
    const msg = root.querySelector('.rec-msg');
    current.starting = true;
    playButton.textContent = 'Loading…';
    let engine = null, playback = null;
    try {
      const source = await loadSource(ctx, r.source, r.bpm, buffers);
      engine = await current.plugin.createEngine(ctx);
      // Leaving the tool, switching mode or changing level while loading cancels the start.
      if (view !== current || current.resolved !== r || stopCount !== stopsBefore) { engine.dispose(); return; }
      engine.set(current.hearing === 'mystery' ? r.target : current.panel.get(), r.bpm);
      playback = connectPlayback(ctx, engine, { source, click: clickBuffer(ctx, r.bpm), clickOn: current.click });
      playback.start(ctx.currentTime + 0.05);
      api.setCurrent({
        tool: 'fxrec',
        src: { stop: () => playback.stop() },
        onstop: () => {
          if (view === current) {
            current.engine = null;
            current.playback = null;
            playButton.textContent = 'Play';
          }
        },
      });
      current.engine = engine;
      current.playback = playback;
      playButton.textContent = 'Stop';
    } catch (e) {
      if (engine && !playback) engine.dispose();
      msg.style.color = 'var(--bad)';
      msg.textContent = `Couldn't start the sound. ${e.message}`;
    } finally {
      current.starting = false;
      if (!current.engine && view === current) playButton.textContent = 'Play';
    }
  }

  function setHearing(which) {
    view.hearing = which;
    root.querySelectorAll('[data-h]').forEach(b => {
      b.classList.toggle('on', b.dataset.h === which);
      b.setAttribute('aria-pressed', String(b.dataset.h === which));
    });
    if (view.engine) view.engine.set(which === 'mystery' ? view.resolved.target : view.panel.get(), view.resolved.bpm);
  }

  function toggleClick() {
    view.click = !view.click;
    const b = root.querySelector('.rec-click');
    b.classList.toggle('on', view.click);
    b.setAttribute('aria-pressed', String(view.click));
    b.textContent = `Click: ${view.click ? 'On' : 'Off'}`;
    if (view.playback) view.playback.setClick(view.click);
  }

  function submit() {
    const { task, plugin, resolved: r } = view;
    const msg = root.querySelector('.rec-msg');
    progress.recordAttempt(task.id, view.level);
    view.attempts++;
    root.querySelector('.rec-attempt').textContent = `Attempt ${view.attempts}`;
    const result = markAttempt(plugin, r, view.panel.get());

    if (!result.pass) {
      view.misses++;
      const matched = result.rows.filter(row => row.ok).length;
      msg.style.color = 'var(--bad)';
      let html = `${matched} of ${result.rows.length} matched.`;
      if (view.misses >= 2) {
        const hints = hintLines(plugin, result.rows);
        if (r.hint) hints.push(r.hint);
        html += `<ul class="rec-hints">${hints.map(h => `<li>${esc(h)}</li>`).join('')}</ul>`;
      } else {
        html += ' <span class="small">Listen to the mystery again and adjust. A hint appears after two misses.</span>';
      }
      msg.innerHTML = html;
      return;
    }

    progress.markPassed(task.id, view.level);
    msg.style.color = 'var(--ok)';
    msg.textContent = `Matched! Level ${view.level} passed.`;
    showResult(result);
    root.querySelectorAll('[data-level]').forEach(b => { b.disabled = Number(b.dataset.level) > progress.unlockedLevel(task.id); });
  }

  function showResult(result) {
    const { task, plugin, resolved: r } = view;
    const ids = plugin.layout.flatMap(s => s.ids).filter(id => {
      const p = plugin.params.find(x => x.id === id);
      const shown = !p.showWhen || Object.entries(p.showWhen).every(([k, v]) => r.target[k] === v);
      return shown && r.target[id] !== p.default;
    });
    const host = root.querySelector('.rec-result');
    host.innerHTML = `
      <div class="scroll"><table class="rec-marks">
        <thead><tr><th>Control</th><th>Yours</th><th>Mystery</th><th></th></tr></thead>
        <tbody>${result.rows.map(row => `<tr><td>${esc(row.label)}</td><td>${esc(row.yours)}</td><td>${esc(row.target)}</td><td>${row.ok ? '✓' : '✗'}</td></tr>`).join('')}</tbody>
      </table></div>
      <p class="small rec-mystery"><b>The full mystery setting:</b> ${ids.map(id => `${esc(plugin.paramLabel(id))} ${esc(plugin.format(id, r.target[id]))}`).join(' · ')}</p>
      <div class="card rec-reveal">
        <h4>How it was done</h4>
        <p>${esc(textOf(task.reveal.original, r.bpm))}</p>
        <h4>In Logic</h4>
        <p>${esc(textOf(task.reveal.logic, r.bpm))}</p>
        <p class="small">Sources: ${task.reveal.sources.map(u => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u.replace(/^https:\/\//, ''))}</a>`).join(' · ')}</p>
      </div>
      <div class="rec-qf"></div>
      <div class="row" style="margin-top:12px">
        <button class="rec-qf-again" hidden>Try another Quick-Fire 5</button>
        ${view.level < LEVELS ? '<button class="pri rec-next">Next level</button>' : '<button class="pri rec-done">Back to all tasks</button>'}
      </div>`;
    const next = host.querySelector('.rec-next');
    if (next) next.addEventListener('click', () => loadLevel(view.level + 1));
    const done = host.querySelector('.rec-done');
    if (done) done.addEventListener('click', showList);
    host.querySelector('.rec-qf-again').addEventListener('click', startQuickFire);
    startQuickFire();
  }

  function startQuickFire() {
    cancelQuickFire();
    const { task, resolved: r } = view;
    const level = view.level;
    const questions = drawQuickFire(task.quickfire, { level, seen: progress.seenQuestions(task.id), bpm: r.bpm });
    const again = root.querySelector('.rec-qf-again');
    again.hidden = true;
    qf = mountQuickFire(root.querySelector('.rec-qf'), {
      questions,
      store: api.store,
      onDone: score => {
        progress.recordQuickFire(task.id, level, score);
        progress.addSeen(task.id, questions.map(q => q.id));
        qf = null;
        again.hidden = false;
      },
    });
  }

  showMode();
  showList();
}

const root = document.getElementById('fxRec');
if (root && window.MTGToolkit && !root.dataset.ready) {
  root.dataset.ready = '1';
  initRecreate(root, window.MTGToolkit);
}
