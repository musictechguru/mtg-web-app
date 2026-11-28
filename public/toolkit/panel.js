// Renders a Logic-style panel for one plugin from its definition: Logic's control names, menus
// and grouping, drawn in the toolkit's own style. Knobs drag, take arrow keys and reset on
// double-click; Stereo Link mirrors edits; Routing applies its preset.

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DRAG_PX = 150;
const SWEEP = 270;
const EPS = 1e-6;
let uid = 0;

// PROVISIONAL: Logic shows notes and dots around its Delay Time knob; the exact set is on
// Thor's checklist. Picking one resets Deviation, as Apple's guide says.
const NOTE_CHIPS = [
  [0.25, '1/16', '1/16'], [0.5, '1/8', '1/8'], [1, '1/4', '1/4'], [2, '1/2', '1/2'], [4, '1/1', '1/1'],
  [0.375, '1/16.', '1/16 dotted'], [0.75, '1/8.', '1/8 dotted'], [1.5, '1/4.', '1/4 dotted'], [3, '1/2.', '1/2 dotted'],
];

function arcPath(fraction) {
  if (fraction <= 0.001) return '';
  const r = 26, start = -SWEEP / 2, end = start + SWEEP * Math.min(1, fraction);
  const pt = a => [32 + r * Math.sin((a * Math.PI) / 180), 32 - r * Math.cos((a * Math.PI) / 180)];
  const [x0, y0] = pt(start), [x1, y1] = pt(end);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${end - start > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

export function renderPanel(el, plugin, opts = {}) {
  const P = Object.fromEntries(plugin.params.map(p => [p.id, p]));
  const grids = plugin.grid || [];
  let state = { ...plugin.defaults(), ...(opts.settings || {}) };
  let lockedSet = new Set(opts.locked || []);
  let bpm = opts.bpm;
  const onChange = opts.onChange || (() => {});
  const controls = [];

  const sideOf = id => (/^[LR]\./.test(id) ? id[0] : null);
  let mixedSides = false;
  const labelOf = p => (mixedSides && p.channel ? plugin.paramLabel(p.id) : p.label);
  const twinOf = id => (id[0] === 'L' ? 'R' : 'L') + id.slice(1);
  const gridBeats = note => (grids.find(g => g.id === note) || { beats: 0.25 }).beats;
  const onGrid = (v, g) => Math.abs(v / g - Math.round(v / g)) <= EPS;
  const coarsestFit = v => [...grids].sort((a, b) => b.beats - a.beats).find(g => onGrid(v, g.beats) && Math.round(v / g.beats) >= 1);

  // Knob position (0..1) for a value, and back. ms knobs are squared for finer short times,
  // Hz is logarithmic, synced delay times move in steps of the side's Note grid.
  function range(p, s = state) {
    if (p.unit === 'beats') return [gridBeats(s[`${sideOf(p.id)}.note`]), p.max];
    return [p.min, p.max];
  }
  function toPos(p, v) {
    const [min, max] = range(p);
    if (p.unit === 'ms') return Math.sqrt(Math.max(0, v - min) / (max - min));
    if (p.unit === 'Hz') return Math.log(v / min) / Math.log(max / min);
    return (v - min) / (max - min);
  }
  function fromPos(p, pos) {
    const [min, max] = range(p);
    pos = Math.min(1, Math.max(0, pos));
    if (p.unit === 'ms') return Math.round(min + (max - min) * pos * pos);
    if (p.unit === 'Hz') return Math.round(min * Math.pow(max / min, pos));
    if (p.unit === 'beats') return min + Math.round((pos * (max - min)) / min) * min;
    const step = p.step || 1;
    return min + Math.round((pos * (max - min)) / step) * step;
  }
  const stepOf = p => (p.unit === 'beats' ? gridBeats(state[`${sideOf(p.id)}.note`]) : p.step || 1);

  function clampNumber(p, v) {
    if (p.unit === 'beats') return v;
    let x = Math.min(p.max, Math.max(p.min, v));
    if (p.step) x = Math.round(x / p.step) * p.step;
    else if (p.unit === 'Hz') x = Math.round(x);
    return x;
  }

  // Keep each synced delay on its Note grid: a Note change snaps the delay to the new grid; a
  // delay set off-grid (a quick note, ÷2) switches the Note grid to the coarsest that fits it.
  function fitSync(next, x, snap) {
    const id = `${x}.delaySync`;
    const p = P[id];
    if (!p) return;
    let v = Math.min(p.max, Math.max(p.min, next[id]));
    const g = gridBeats(next[`${x}.note`]);
    if (!onGrid(v, g)) {
      const fit = !snap && coarsestFit(v);
      if (fit && !lockedSet.has(`${x}.note`)) next[`${x}.note`] = fit.id;
      else v = Math.max(g, Math.round(v / g) * g);
    }
    next[id] = Math.min(p.max, v);
  }

  function apply(changes, primary) {
    if (lockedSet.has(primary)) return;
    const next = { ...state };
    for (const [id, v] of Object.entries(changes)) if (!lockedSet.has(id)) next[id] = v;

    const side = sideOf(primary);
    // PROVISIONAL: Stereo Link moves the other side by the same amount (Apple: "Relative values
    // are maintained") and copies menus and buttons.
    if (side && state.stereoLink && primary !== 'stereoLink') {
      for (const id of Object.keys(changes)) {
        const twin = twinOf(id);
        if (!P[twin] || lockedSet.has(twin) || sideOf(id) !== side) continue;
        const before = state[id], after = next[id];
        next[twin] = typeof before === 'number' && typeof after === 'number' && id === primary ? state[twin] + (after - before) : after;
      }
    }

    for (const id of Object.keys(next)) if (P[id] && typeof next[id] === 'number') next[id] = clampNumber(P[id], next[id]);
    const snap = primary.endsWith('.note');
    for (const x of ['L', 'R']) fitSync(next, x, snap);

    const presets = plugin.routingPresets || {};
    if (primary === 'routing') {
      for (const [id, v] of Object.entries(presets[next.routing] || {})) if (!lockedSet.has(id)) next[id] = v;
    } else if (!lockedSet.has('routing') && next.routing !== 'Customized') {
      const preset = presets[state.routing];
      if (preset && Object.keys(preset).some(id => next[id] !== preset[id])) next.routing = 'Customized';
    }

    state = next;
    update();
    onChange({ ...state });
  }

  function knob(p, wrap, extra) {
    const x = sideOf(p.id);
    const fieldId = `rec-f${++uid}`;
    const isDelay = p.unit === 'beats' || p.unit === 'ms';
    wrap.innerHTML = `
      <div class="rec-knob" role="slider" tabindex="0" aria-label="${esc(plugin.paramLabel(p.id))}">
        <svg viewBox="0 0 64 64" aria-hidden="true"><path class="rec-knob-track" d="${arcPath(1)}"/><path class="rec-knob-arc"/><line class="rec-knob-pointer" x1="32" y1="32" x2="32" y2="12"/></svg>
      </div>
      <div class="rec-label">${esc(labelOf(p))}</div>
      ${p.unit === 'ms' ? `<input type="number" class="rec-num" id="${fieldId}" min="${p.min}" max="${p.max}" step="${p.step || 1}" aria-label="${esc(plugin.paramLabel(p.id))} in ms">` : '<div class="rec-value"></div>'}`;
    if (isDelay) {
      extra.className = 'rec-extra';
      extra.innerHTML = `
        ${p.unit === 'beats' ? `<div class="rec-chips" role="group" aria-label="${esc(plugin.paramLabel(p.id))} note values">${NOTE_CHIPS.map(([b, text, name]) => `<button class="chip" data-beats="${b}" aria-label="${name}" title="${name}">${text}</button>`).join('')}</div>` : ''}
        <div class="rec-mini"><button class="tg" data-act="half" aria-label="Halve ${esc(plugin.paramLabel(p.id))}">÷2</button><button class="tg" data-act="double" aria-label="Double ${esc(plugin.paramLabel(p.id))}">×2</button></div>`;
    }
    const k = wrap.querySelector('.rec-knob');
    const arc = wrap.querySelector('.rec-knob-arc');
    const pointer = wrap.querySelector('.rec-knob-pointer');
    const readout = wrap.querySelector('.rec-value');
    const num = wrap.querySelector('.rec-num');
    let drag = null;

    k.addEventListener('pointerdown', e => {
      if (lockedSet.has(p.id)) return;
      drag = { y: e.clientY, pos: toPos(p, state[p.id]) };
      k.setPointerCapture(e.pointerId);
      k.focus();
      e.preventDefault();
    });
    k.addEventListener('pointermove', e => {
      if (!drag) return;
      const v = fromPos(p, drag.pos + (drag.y - e.clientY) / DRAG_PX);
      if (Math.abs(v - state[p.id]) > EPS) apply({ [p.id]: v }, p.id);
    });
    const end = () => { drag = null; };
    k.addEventListener('pointerup', end);
    k.addEventListener('pointercancel', end);
    k.addEventListener('dblclick', () => apply({ [p.id]: p.default }, p.id));
    k.addEventListener('keydown', e => {
      if (lockedSet.has(p.id)) return;
      const step = stepOf(p), [min, max] = range(p);
      let v = state[p.id];
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') v += step;
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') v -= step;
      else if (e.key === 'PageUp') v += step * 10;
      else if (e.key === 'PageDown') v -= step * 10;
      else if (e.key === 'Home') v = min;
      else if (e.key === 'End') v = max;
      else return;
      e.preventDefault();
      apply({ [p.id]: Math.min(max, Math.max(min, v)) }, p.id);
    });
    if (num) num.addEventListener('change', () => apply({ [p.id]: Number(num.value) }, p.id));
    extra.querySelectorAll('.chip').forEach(b => b.addEventListener('click', () => {
      apply({ [p.id]: Number(b.dataset.beats), [`${x}.deviation`]: 0 }, p.id);
    }));
    extra.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => {
      apply({ [p.id]: b.dataset.act === 'half' ? state[p.id] / 2 : state[p.id] * 2 }, p.id);
    }));

    return locked => {
      const v = state[p.id];
      const [min, max] = range(p);
      const fraction = Math.min(1, Math.max(0, toPos(p, v)));
      arc.setAttribute('d', arcPath(fraction));
      pointer.setAttribute('transform', `rotate(${-SWEEP / 2 + SWEEP * fraction} 32 32)`);
      let text = plugin.format(p.id, v);
      if (p.unit === 'beats' && bpm && plugin.delaySeconds) text += ` (${Math.round(plugin.delaySeconds(state, x, bpm) * 1000)} ms)`;
      k.setAttribute('aria-valuemin', String(min));
      k.setAttribute('aria-valuemax', String(max));
      k.setAttribute('aria-valuenow', String(v));
      k.setAttribute('aria-valuetext', text);
      k.setAttribute('aria-disabled', String(locked));
      k.tabIndex = locked ? -1 : 0;
      if (readout) readout.textContent = text;
      if (num) { num.value = String(v); num.disabled = locked; }
      extra.querySelectorAll('button').forEach(b => { b.disabled = locked; });
      extra.querySelectorAll('.chip').forEach(b => {
        const on = Math.abs(Number(b.dataset.beats) - v) <= EPS;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', String(on));
      });
    };
  }

  function slider(p, wrap) {
    const id = `rec-s${++uid}`;
    const log = p.unit === 'Hz';
    const toSlider = v => Math.round((log ? Math.log(v / p.min) / Math.log(p.max / p.min) : (v - p.min) / (p.max - p.min)) * 1000);
    const fromSlider = s => (log ? p.min * Math.pow(p.max / p.min, s / 1000) : p.min + ((p.max - p.min) * s) / 1000);
    wrap.innerHTML = `<label class="rec-label" for="${id}">${esc(labelOf(p))}</label>
      <input type="range" id="${id}" min="0" max="1000" step="1" aria-label="${esc(plugin.paramLabel(p.id))}"><div class="rec-value"></div>`;
    const input = wrap.querySelector('input'), readout = wrap.querySelector('.rec-value');
    input.addEventListener('input', () => apply({ [p.id]: fromSlider(Number(input.value)) }, p.id));
    return locked => {
      input.value = String(toSlider(state[p.id]));
      input.disabled = locked;
      input.setAttribute('aria-valuetext', plugin.format(p.id, state[p.id]));
      readout.textContent = plugin.format(p.id, state[p.id]);
    };
  }

  function menu(p, wrap) {
    const id = `rec-m${++uid}`;
    wrap.innerHTML = `<label class="rec-label" for="${id}">${esc(labelOf(p))}</label>
      <select id="${id}" aria-label="${esc(plugin.paramLabel(p.id))}">${p.options.map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join('')}</select>`;
    const select = wrap.querySelector('select');
    select.addEventListener('change', () => apply({ [p.id]: select.value }, p.id));
    return locked => { select.value = state[p.id]; select.disabled = locked; };
  }

  function button(p, wrap) {
    wrap.innerHTML = `<button class="tg" aria-label="${esc(plugin.paramLabel(p.id))}">${esc(labelOf(p))}</button>`;
    const b = wrap.querySelector('button');
    b.addEventListener('click', () => apply({ [p.id]: !state[p.id] }, p.id));
    return locked => {
      b.classList.toggle('on', !!state[p.id]);
      b.setAttribute('aria-pressed', String(!!state[p.id]));
      b.disabled = locked;
    };
  }

  function field(p, wrap) {
    const id = `rec-n${++uid}`;
    wrap.innerHTML = `<label class="rec-label" for="${id}">${esc(labelOf(p))}</label>
      <input type="number" class="rec-num" id="${id}" min="${p.min}" max="${p.max}" step="${p.step || 1}" aria-label="${esc(plugin.paramLabel(p.id))}${p.unit ? ` in ${p.unit}` : ''}">`;
    const input = wrap.querySelector('input');
    input.addEventListener('change', () => apply({ [p.id]: Number(input.value) }, p.id));
    return locked => { input.value = String(state[p.id]); input.disabled = locked; };
  }

  const makers = { knob, slider, menu, button, field };

  function makeControl(p) {
    const wrap = document.createElement('div');
    wrap.className = `rec-ctl rec-ctl-${p.control}`;
    wrap.dataset.id = p.id;
    const extra = document.createElement('div');
    extra.dataset.for = p.id;
    const draw = makers[p.control](p, wrap, extra);
    return {
      wrap,
      extra: extra.childElementCount ? extra : null,
      update() {
        const shown = !p.showWhen || Object.entries(p.showWhen).every(([k, v]) => state[k] === v);
        wrap.hidden = !shown;
        extra.hidden = !shown;
        const locked = lockedSet.has(p.id);
        wrap.classList.toggle('locked', locked);
        if (locked) wrap.title = 'Set for this level';
        else wrap.removeAttribute('title');
        draw(locked);
      },
    };
  }

  function update() {
    for (const c of controls) c.update();
  }

  el.innerHTML = '';
  const panel = document.createElement('div');
  panel.className = 'rec-panel';
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', `${plugin.name} controls`);
  panel.innerHTML = `<div class="rec-panel-head"><b>${esc(plugin.name)}</b><span class="small">Logic Pro ${esc(plugin.logicVersion)} · ${esc(plugin.menuPath)}</span></div>`;
  // Each section: a row of knobs, then any knob extras (note chips, ÷2 and ×2), then a grid of
  // menus, sliders, fields and buttons, each group in Logic's order.
  for (const section of plugin.layout) {
    // A section holding both sides' controls (Global and Output Mix) names the side on each label.
    mixedSides = new Set(section.ids.map(sideOf).filter(Boolean)).size > 1;
    const sec = document.createElement('section');
    sec.className = 'rec-sec';
    sec.innerHTML = `<h4>${esc(section.title)}</h4>`;
    const knobs = document.createElement('div');
    knobs.className = 'rec-knobs';
    const extras = document.createElement('div');
    extras.className = 'rec-extras';
    const fields = document.createElement('div');
    fields.className = 'rec-fields';
    for (const id of section.ids) {
      const c = makeControl(P[id]);
      controls.push(c);
      (P[id].control === 'knob' ? knobs : fields).appendChild(c.wrap);
      if (c.extra) extras.appendChild(c.extra);
    }
    for (const group of [knobs, extras, fields]) if (group.childElementCount) sec.appendChild(group);
    panel.appendChild(sec);
  }
  el.appendChild(panel);
  update();

  return {
    get: () => ({ ...state }),
    set(settings) {
      state = { ...plugin.defaults(), ...settings };
      update();
    },
    setLocked(ids) {
      lockedSet = new Set(ids);
      update();
    },
    setBpm(value) {
      bpm = value;
      update();
    },
    destroy() {
      el.innerHTML = '';
    },
  };
}
