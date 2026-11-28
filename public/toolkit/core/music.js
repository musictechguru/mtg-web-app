// Note values, beats and milliseconds. Pure: safe to import in Node and the browser.
// A beat is a crotchet (1/4 note). Ids use Logic-style names: "." = dotted, "T" = triplet.

export const NOTES = [
  { id: '1/1', beats: 4, uk: 'semibreve' },
  { id: '1/2.', beats: 3, uk: 'dotted minim' },
  { id: '1/2', beats: 2, uk: 'minim' },
  { id: '1/2T', beats: 4 / 3, uk: 'minim triplet' },
  { id: '1/4.', beats: 1.5, uk: 'dotted crotchet' },
  { id: '1/4', beats: 1, uk: 'crotchet' },
  { id: '1/4T', beats: 2 / 3, uk: 'crotchet triplet' },
  { id: '1/8.', beats: 0.75, uk: 'dotted quaver' },
  { id: '1/8', beats: 0.5, uk: 'quaver' },
  { id: '1/8T', beats: 1 / 3, uk: 'quaver triplet' },
  { id: '1/16.', beats: 0.375, uk: 'dotted semiquaver' },
  { id: '1/16', beats: 0.25, uk: 'semiquaver' },
  { id: '1/16T', beats: 1 / 6, uk: 'semiquaver triplet' },
  { id: '1/32', beats: 0.125, uk: 'demisemiquaver' },
];

export function beatMs(bpm) {
  return 60000 / bpm;
}

export function beatsToMs(beats, bpm) {
  return beats * beatMs(bpm);
}

export function noteMs(id, bpm) {
  const note = NOTES.find(n => n.id === id);
  if (!note) throw new Error('Unknown note: ' + id);
  return beatsToMs(note.beats, bpm);
}

export function noteByBeats(beats) {
  return NOTES.find(n => Math.abs(n.beats - beats) <= 1e-6) || null;
}

export function octaves(a, b) {
  return Math.abs(Math.log2(a / b));
}
