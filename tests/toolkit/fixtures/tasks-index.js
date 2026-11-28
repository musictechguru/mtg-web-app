// Test fixture: one valid task and one invalid task, in the same shape as public/toolkit/tasks/index.js.

export function validTask() {
  const quickfire = [];
  for (let level = 1; level <= 5; level++) {
    for (let n = 0; n < 5; n++) {
      quickfire.push({ id: `q${level}-${n}`, level, prompt: `Level ${level} question ${n}?`, options: ['Right', 'Wrong one', 'Wrong two', 'Wrong three'], explain: 'Because.' });
    }
  }
  quickfire.push({
    id: 'calc',
    level: 'any',
    make: ({ bpm }) => ({ prompt: `At ${bpm} BPM, how long is a 1/4 delay?`, options: [`${Math.round(60000 / bpm)} ms`, 'a', 'b', 'c'], explain: '60,000 ÷ BPM.' }),
  });
  const level = (name, extra = {}) => ({
    name,
    brief: 'Match the mystery delay.',
    target: { tempoSync: true, delaySync: 0.75, feedback: 30 },
    exact: ['delaySync'],
    tolerance: { feedback: 10 },
    locked: ['tempoSync'],
    ...extra,
  });
  return {
    id: 'fixture-valid',
    status: 'draft',
    checked: { by: '', date: '' },
    effect: 'Delay',
    plugin: 'stereo-delay',
    title: 'Fixture task',
    reference: { artist: 'Test Artist', song: 'Test Song', year: 2000, youtubeId: '', start: null, listenFor: 'Listen for the echo.' },
    specTag: { components: ['C3'], area: 'Recording and production techniques for both corrective and creative purposes', topic: 'Delay' },
    source: { kind: 'synth', id: 'clean-guitar', pattern: 'sparse', bpm: 120 },
    levels: [
      level('One'),
      level('Two', { random: { delaySync: [0.5, 0.75, 1] } }),
      level('Three'),
      level('Four'),
      level('Five', { random: { bpm: [90, 140], source: ['clean-guitar:sparse', 'perc:sparse'] } }),
    ],
    reveal: {
      original: 'How it was done.',
      logic: ({ bpm }) => `Set Stereo Delay to a dotted 1/8 at ${bpm} BPM.`,
      sources: ['https://example.com/source'],
    },
    quickfire,
  };
}

export default [validTask(), { ...validTask(), id: 'fixture-invalid', levels: [] }];
