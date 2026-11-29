// Per-task progress for Recreate tasks, kept on the student's device through the toolkit's
// store (saved as mtg_rec_<taskId>). If storage is blocked, it carries on in memory. Pure.

const LEVELS = 5;
const blank = () => ({
  passed: Array(LEVELS).fill(false),
  attempts: Array(LEVELS).fill(0),
  qf: Array(LEVELS).fill(null),
  seen: [],
});

function clean(saved) {
  const state = blank();
  if (!saved || typeof saved !== 'object') return state;
  const fill = (key, ok) => {
    if (Array.isArray(saved[key]) && saved[key].length === LEVELS && saved[key].every(ok)) state[key] = saved[key].slice();
  };
  fill('passed', v => typeof v === 'boolean');
  fill('attempts', v => Number.isInteger(v) && v >= 0);
  fill('qf', v => v === null || typeof v === 'number');
  if (Array.isArray(saved.seen)) state.seen = saved.seen.filter(v => typeof v === 'string');
  return state;
}

export function createProgress(store) {
  const memory = {};
  const key = id => 'rec_' + id;

  function load(id) {
    if (!memory[id]) {
      let saved = null;
      try { saved = store ? store.get(key(id), null) : null; } catch { saved = null; }
      memory[id] = clean(saved);
    }
    return memory[id];
  }

  function save(id) {
    try { if (store) store.set(key(id), memory[id]); } catch { /* storage blocked: keep going in memory */ }
  }

  function update(id, change) {
    change(load(id));
    save(id);
  }

  return {
    unlockedLevel(id) {
      const { passed } = load(id);
      let level = 1;
      while (level < LEVELS && passed[level - 1]) level++;
      return level;
    },
    recordAttempt(id, level) {
      update(id, s => { s.attempts[level - 1]++; });
    },
    markPassed(id, level) {
      update(id, s => { s.passed[level - 1] = true; });
    },
    recordQuickFire(id, level, score) {
      update(id, s => { s.qf[level - 1] = Math.max(s.qf[level - 1] ?? 0, score); });
    },
    seenQuestions(id) {
      return load(id).seen.slice();
    },
    addSeen(id, ids) {
      update(id, s => { s.seen = [...new Set([...s.seen, ...ids])].slice(-200); });
    },
  };
}
