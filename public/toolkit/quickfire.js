// Quick-Fire 5 UI: five timed multiple-choice questions after a Recreate level.
// Shared so the Compressor and Mix trainers can use it later.

import { createSessionSetting } from './core/settings.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// "More time" lasts for the session even where storage is blocked (managed school browsers).
const moreTimeSettings = new WeakMap();
const NO_STORE = {};
function moreTimeSetting(store) {
  const owner = store || NO_STORE;
  if (!moreTimeSettings.has(owner)) moreTimeSettings.set(owner, createSessionSetting(store, 'qfMoreTime', false));
  return moreTimeSettings.get(owner);
}

export function mountQuickFire(el, { questions, store, onDone }) {
  const timers = new Set();
  const later = (fn, ms) => {
    const t = setTimeout(() => { timers.delete(t); fn(); }, ms);
    timers.add(t);
  };
  const clearAll = () => { for (const t of timers) clearTimeout(t); timers.clear(); };
  const setting = moreTimeSetting(store);
  const moreTime = () => !!setting.get();
  const seconds = () => (moreTime() ? 15 : 10);

  let index = 0, score = 0, locked = false;
  const results = [];

  function intro() {
    el.innerHTML = `<div class="qf">
      <div class="row" style="justify-content:space-between"><h3>Quick-Fire 5</h3>
      <button class="tg qf-more${moreTime() ? ' on' : ''}" aria-pressed="${moreTime()}">More time</button></div>
      <p class="small qf-rule">${questions.length} questions, ${seconds()} seconds each. Tap an answer before the bar runs out.</p>
      <button class="pri qf-start">Start Quick-Fire 5</button></div>`;
    el.querySelector('.qf-more').onclick = e => {
      setting.set(!moreTime());
      e.currentTarget.classList.toggle('on', moreTime());
      e.currentTarget.setAttribute('aria-pressed', String(moreTime()));
      el.querySelector('.qf-rule').textContent = `${questions.length} questions, ${seconds()} seconds each. Tap an answer before the bar runs out.`;
    };
    el.querySelector('.qf-start').onclick = ask;
  }

  function ask() {
    const q = questions[index];
    locked = false;
    el.innerHTML = `<div class="qf">
      <div class="small qf-top">Quick-Fire 5 · Question ${index + 1} of ${questions.length}</div>
      <div class="meter qf-meter" style="margin:8px 0 12px"><i style="width:100%"></i></div>
      <div class="q qf-prompt" style="font-size:clamp(18px,3.4vw,24px);font-weight:600">${esc(q.prompt)}</div>
      <div class="answers qf-options" style="grid-template-columns:repeat(2,minmax(0,1fr))">
        ${q.options.map((o, i) => `<button data-i="${i}">${esc(o)}</button>`).join('')}
      </div>
      <div class="msg qf-msg" aria-live="polite"></div></div>`;
    const bar = el.querySelector('.qf-meter i');
    bar.style.transition = 'none';
    void bar.offsetWidth;
    bar.style.transition = `width ${seconds()}s linear`;
    bar.style.width = '0%';
    el.querySelector('.qf-options').onclick = e => {
      const b = e.target.closest('button[data-i]');
      if (b) answer(Number(b.dataset.i));
    };
    later(() => answer(-1), seconds() * 1000);
  }

  function answer(choice) {
    if (locked) return;
    locked = true;
    clearAll();
    const q = questions[index];
    const ok = choice === q.answer;
    if (ok) score++;
    results.push({ id: q.id, prompt: q.prompt, chosen: choice, ok, correct: q.options[q.answer], explain: q.explain });
    const buttons = el.querySelectorAll('.qf-options button');
    buttons.forEach(b => { b.disabled = true; });
    if (choice >= 0 && !ok) buttons[choice].classList.add('wrong');
    buttons[q.answer].classList.add('right');
    const bar = el.querySelector('.qf-meter i');
    const frozen = getComputedStyle(bar).width;
    bar.style.transition = 'none';
    bar.style.width = frozen;
    const msg = el.querySelector('.qf-msg');
    msg.textContent = ok ? 'Correct!' : choice < 0 ? 'Out of time. The right answer is in green.' : 'Not quite. The right answer is in green.';
    msg.style.color = ok ? 'var(--ok)' : 'var(--bad)';
    later(next, ok ? 700 : 1600);
  }

  function next() {
    index++;
    if (index < questions.length) ask();
    else finish();
  }

  function finish() {
    const misses = results.filter(r => !r.ok);
    el.innerHTML = `<div class="qf">
      <div class="small">Quick-Fire 5 complete</div>
      <div class="big qf-score" style="margin:6px 0">Score ${score} / ${questions.length}</div>
      ${misses.length ? `<h3 style="margin-top:12px">To go over</h3><ul class="qf-misses" style="padding-left:18px;margin:8px 0 0">
        ${misses.map(m => `<li style="margin-bottom:8px">${esc(m.prompt)}<br><b>${esc(m.correct)}</b><span class="small"> · ${esc(m.explain)}</span></li>`).join('')}
      </ul>` : '<p class="small">Full marks. Nice work.</p>'}</div>`;
    if (onDone) onDone(score, results);
  }

  intro();

  return {
    cancel() {
      clearAll();
      locked = true;
      el.innerHTML = '';
    },
  };
}
