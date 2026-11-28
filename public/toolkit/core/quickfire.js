// Quick-Fire 5: turns a task's question bank into a round of questions. Pure.
// Bank entries list the correct answer first (options[0]); options are shuffled here.

function shuffleWith(items, rng) {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function resolveQuestion(entry, { bpm, rng = Math.random } = {}) {
  const base = entry.make ? entry.make({ bpm, rng }) : entry;
  const order = shuffleWith(base.options.map((_, i) => i), rng);
  return {
    id: entry.id,
    prompt: base.prompt,
    options: order.map(i => base.options[i]),
    answer: order.indexOf(0),
    explain: base.explain,
  };
}

// Order of preference: this level's unseen questions, unseen any-level ones, unseen questions
// from earlier levels (so retries vary), then the same groups again among those already seen.
// Questions from later levels are never used.
export function drawQuickFire(bank, { level, seen = [], bpm, rng = Math.random, count = 5 } = {}) {
  const seenIds = new Set(seen);
  const earlier = e => typeof e.level === 'number' && e.level < level;
  const groups = [
    bank.filter(e => e.level === level && !seenIds.has(e.id)),
    bank.filter(e => e.level === 'any' && !seenIds.has(e.id)),
    bank.filter(e => earlier(e) && !seenIds.has(e.id)),
    bank.filter(e => e.level === level && seenIds.has(e.id)),
    bank.filter(e => e.level === 'any' && seenIds.has(e.id)),
    bank.filter(e => earlier(e) && seenIds.has(e.id)),
  ];
  const picked = [];
  for (const group of groups) {
    for (const entry of shuffleWith(group, rng)) {
      if (picked.length >= count) break;
      if (!picked.includes(entry)) picked.push(entry);
    }
  }
  return picked.map(entry => resolveQuestion(entry, { bpm, rng }));
}
