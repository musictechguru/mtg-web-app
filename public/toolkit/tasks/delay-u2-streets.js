// Recreate task: U2 – "Where the Streets Have No Name" (1987), Logic Stereo Delay.
// DRAFT: the figures come from Thor's delay homework and Studio Effects slide (dotted 1/8 at
// 125 BPM, mixed equally with the dry guitar) and, for level 4, from a fan analysis
// (amnesta.net). Thor checks the facts, picks the clip start time and sets status 'live'.
import stereoDelay from '../plugins/stereo-delay.js';
import { noteMs, beatsToMs } from '../core/music.js';

const mix = stereoDelay.outputMixFor;
const ms = v => `${Math.round(v)} ms`;
const LOCK_LINKED = ['tempoSync', 'stereoLink', 'routing'];
const LOCK_SPLIT = ['tempoSync', 'routing'];

export default {
  id: 'delay-u2-streets',
  status: 'draft',
  checked: { by: '', date: '' },
  effect: 'Delay',
  plugin: 'stereo-delay',
  title: 'Match the Delay',
  reference: {
    artist: 'U2',
    song: 'Where the Streets Have No Name',
    year: 1987,
    youtubeId: 'GzZWSrr5wFI',
    start: null,
    listenFor: 'Listen for each guitar note coming back a dotted quaver later, filling the gaps into a run of sixteenths.',
  },
  specTag: {
    components: ['C3', 'C4'],
    area: 'Recording and production techniques for both corrective and creative purposes',
    topic: 'Tempo-synced delay (dotted 1/8)',
  },
  source: { kind: 'synth', id: 'clean-guitar', pattern: 'sparse', bpm: 125 },
  // Where the student's panel starts: a 1/16 (never an answer here), no delay in the mix yet, and
  // Feedback well away from every answer, so nothing passes until the student sets it.
  start: { delaySync: 0.25, feedback: 50, outputMix: 0 },

  levels: [
    {
      name: 'One loud dotted-quaver delay',
      brief: 'One loud delay on both sides. Find the note value first, then match how many repeats you hear and how loud they are.',
      target: { tempoSync: true, stereoLink: true, routing: 'Straight', delaySync: 0.75, feedback: 30, outputMix: mix(1) },
      exact: ['delaySync'],
      tolerance: { feedback: 10, outputMix: 10 },
      locked: LOCK_LINKED,
      hint: 'Count against the click: a dotted 1/8 comes back three sixteenths after each note.',
    },
    {
      name: 'Quieter: 1/8, dotted 1/8 or 1/4?',
      brief: 'A quieter delay. Is it a 1/8, a dotted 1/8 or a 1/4? Listen to where the repeat lands against the click.',
      target: { tempoSync: true, stereoLink: true, routing: 'Straight', outputMix: mix(0.5) },
      random: { delaySync: [0.5, 0.75, 1], feedback: { min: 10, max: 30, step: 5 } },
      exact: ['delaySync'],
      tolerance: { feedback: 10, outputMix: 10 },
      locked: LOCK_LINKED,
      hint: 'A 1/8 lands exactly halfway to the next click, a 1/4 lands on it, and a dotted 1/8 falls in between.',
    },
    {
      name: 'Left and right set differently',
      brief: 'Stereo Link is off, so the left and right repeats land at different times. Use headphones and match each side.',
      target: { tempoSync: true, stereoLink: false, routing: 'Straight', 'L.delaySync': 1, 'R.delaySync': 0.75, feedback: 25, outputMix: mix(1) },
      exact: ['delaySync'],
      tolerance: { feedback: 10 },
      locked: LOCK_SPLIT,
      hint: 'Listen to one ear at a time. The side that answers on the next click is a 1/4.',
    },
    {
      name: 'The Edge’s two-delay setup',
      brief: 'Two delays, as a fan analysis hears them on the record: a dotted 1/8 on the right and a longer 9/32 on the left, with the right repeats louder.',
      source: { id: 'clean-guitar', pattern: 'eighths' },
      target: {
        tempoSync: true, stereoLink: false, routing: 'Straight',
        'R.delaySync': 0.75, 'L.delaySync': 1.125,
        'R.outputMix': mix(0.7), 'L.outputMix': mix(0.5),
        'R.feedback': 15, 'L.feedback': 0,
      },
      exact: ['delaySync'],
      tolerance: { outputMix: 10, feedback: 10 },
      locked: LOCK_SPLIT,
      hint: '9/32 is a dotted 1/8 and half again. Set the Note grid to 1/32 to reach it.',
    },
    {
      name: 'Random tempo or sound',
      brief: 'A new tempo or a new sound every time. Find the note value, the number of repeats and the level.',
      target: { tempoSync: true, stereoLink: true, routing: 'Straight' },
      random: {
        bpm: [90, 140],
        source: ['clean-guitar:sparse', 'clean-guitar:eighths', 'perc:sparse'],
        delaySync: [0.5, 0.75, 1, 1 / 3, 2 / 3],
        feedback: { min: 10, max: 35, step: 5 },
        outputMix: [mix(0.5), mix(0.7), mix(1)],
      },
      exact: ['delaySync'],
      tolerance: { feedback: 10, outputMix: 10 },
      locked: LOCK_LINKED,
      hint: 'If the repeats fit neither a straight nor a dotted note, try the triplet chips: 1/8T puts three repeats in each beat.',
    },
  ],

  reveal: {
    original: ({ bpm }) =>
      `On The Joshua Tree, The Edge's guitar runs through a digital delay, usually credited to a Korg SDD-3000 (some sources also name an Electro-Harmonix Deluxe Memory Man). ` +
      `He plays straight eighth notes and the delay repeats each one a dotted eighth later, mixed at about the same level as the dry guitar, so the part sounds like a steady run of sixteenths. ` +
      `A fan analysis hears two delays rather than one: about 3/16 (a dotted 1/8) mostly on the right and about 9/32 mostly on the left, each with a little modulation. ` +
      `At this task's ${bpm} BPM that is about ${ms(beatsToMs(0.75, bpm))} and ${ms(beatsToMs(1.125, bpm))}. Stereo Delay has no modulation, so a Chorus after it would add that shimmer.`,
    logic: ({ bpm }) =>
      `In Logic, insert Delay > Stereo Delay and turn Tempo Sync on. Set both sides to a dotted 1/8 (${ms(noteMs('1/8.', bpm))} at ${bpm} BPM), ` +
      `Feedback around 30 % for two or three repeats, and Output Mix so the repeats sit about as loud as the dry guitar. ` +
      `For the two-delay version, turn Stereo Link off: right side a dotted 1/8 (${ms(noteMs('1/8.', bpm))}), left side 9/32 (${ms(beatsToMs(1.125, bpm))}, with the Note grid on 1/32), and the right repeats louder than the left.`,
    sources: ['https://www.amnesta.net/edge_delay/streets.html'],
  },

  quickfire: [
    // Any level: general delay knowledge, so retries bring in new questions.
    { id: 'any-output-mix', level: 'any', prompt: 'Which Stereo Delay control sets how loud the repeats are?', options: ['Output Mix', 'Feedback', 'Deviation', 'Input'], explain: 'Output Mix sets the level of the delayed sound on each side.' },
    { id: 'any-slapback', level: 'any', prompt: 'One short repeat of about 80–150 ms, as on 1950s rock ’n’ roll vocals, is called…', options: ['Slapback delay', 'Ping-pong delay', 'Dotted delay', 'Gated reverb'], explain: 'Slapback is a single quick repeat that thickens a voice without obvious echoes.' },
    { id: 'any-ping-pong', level: 'any', prompt: 'A delay whose repeats bounce between the left and right speakers is a…', options: ['Ping-pong delay', 'Slapback delay', 'Tape echo', 'Reverse delay'], explain: 'Ping-pong delay sends each repeat to the opposite side.' },

    // Level 1: the dotted 1/8 and the controls that shape it.
    {
      id: 'l1-dotted-ms', level: 1,
      make: ({ bpm }) => ({
        prompt: `At ${bpm} BPM, how long is a dotted 1/8 delay?`,
        options: [ms(noteMs('1/8.', bpm)), ms(noteMs('1/8', bpm)), ms(noteMs('1/4', bpm)), ms(noteMs('1/16', bpm))],
        explain: `One beat is 60,000 ÷ ${bpm} = ${ms(noteMs('1/4', bpm))}; a dotted 1/8 is three quarters of a beat.`,
      }),
    },
    { id: 'l1-feedback', level: 1, prompt: 'Which control sets how many repeats you hear?', options: ['Feedback', 'Output Mix', 'Low Cut', 'Deviation'], explain: 'Feedback sends the delayed sound back into the delay, so more feedback gives more repeats.' },
    { id: 'l1-plugin', level: 1, prompt: 'Which Logic plugin did you just use?', options: ['Stereo Delay', 'Tape Delay', 'Delay Designer', 'Sample Delay'], explain: 'Stereo Delay (Delay > Stereo Delay) gives each side its own delay time, feedback and level.' },
    { id: 'l1-sixteenths', level: 1, prompt: 'A dotted 1/8 lasts as long as how many 1/16 notes?', options: ['3', '2', '4', '6'], explain: 'A 1/8 is two 1/16s, and the dot adds half again: three 1/16s.' },
    { id: 'l1-tempo-sync', level: 1, prompt: "Which button locks Stereo Delay's repeats to the project tempo?", options: ['Tempo Sync', 'Stereo Link', 'Feedback Phase', '×2'], explain: 'Tempo Sync sets the delay time as a note value instead of milliseconds.' },

    // Level 2: telling note values apart.
    { id: 'l2-longer', level: 2, prompt: 'Which is longer: a 1/4 or a dotted 1/8?', options: ['1/4', 'Dotted 1/8', 'They are the same', 'It depends on the tempo'], explain: 'A 1/4 is a whole beat; a dotted 1/8 is three quarters of a beat.' },
    {
      id: 'l2-quarter-ms', level: 2,
      make: ({ bpm }) => ({
        prompt: `At ${bpm} BPM, how long is a 1/4 delay?`,
        options: [ms(noteMs('1/4', bpm)), ms(noteMs('1/8', bpm)), ms(noteMs('1/8.', bpm)), ms(noteMs('1/2', bpm))],
        explain: `A 1/4 is one beat: 60,000 ÷ ${bpm}.`,
      }),
    },
    {
      id: 'l2-dot-difference', level: 2,
      make: ({ bpm }) => ({
        prompt: `At ${bpm} BPM, how much longer is a dotted 1/8 than a plain 1/8?`,
        options: [ms(beatsToMs(0.25, bpm)), ms(beatsToMs(0.125, bpm)), ms(beatsToMs(0.5, bpm)), ms(beatsToMs(0.75, bpm))],
        explain: 'The dot adds half the note: half of a 1/8 is a 1/16, a quarter of a beat.',
      }),
    },
    { id: 'l2-output-mix', level: 2, prompt: 'Turning Output Mix down makes the repeats…', options: ['Quieter, but no fewer', 'Fewer, but as loud', 'Closer together', 'Duller'], explain: 'Output Mix sets how loud the delayed sound is; Feedback sets how many repeats there are.' },
    { id: 'l2-halfway', level: 2, prompt: 'Which delay lands exactly halfway between two beats?', options: ['1/8', 'Dotted 1/8', '1/4', '1/8 triplet'], explain: "A 1/8 is half a beat, so the repeat lands on the 'and'." },

    // Level 3: left and right.
    { id: 'l3-stereo-link', level: 3, prompt: 'What does Stereo Link do?', options: ['Moves both sides together', 'Swaps left and right', 'Mutes the right side', 'Syncs to the tempo'], explain: 'With Stereo Link on, changing one side changes the other in the same way.' },
    { id: 'l3-why-split', level: 3, prompt: 'Why set different delay times on the left and right?', options: ['To make the repeats wider', 'To make the delay louder', 'To stop it feeding back', 'To keep it in mono'], explain: 'Repeats arriving at different times on each side spread the sound across the stereo field.' },
    { id: 'l3-crossfeed', level: 3, prompt: 'What does Crossfeed Left to Right do?', options: ['Sends left repeats into the right delay', 'Pans the dry sound right', 'Copies the left settings across', 'Swaps the two inputs'], explain: "Crossfeed feeds one side's delayed sound into the other side's delay." },
    { id: 'l3-headphones', level: 3, prompt: 'What is the best way to check each side of a stereo delay?', options: ['Headphones, one ear at a time', 'One small mono speaker', 'Turn Feedback up full', 'Switch Tempo Sync off'], explain: 'Headphones keep left and right apart, so each side is easy to hear.' },
    {
      id: 'l3-gap', level: 3,
      make: ({ bpm }) => ({
        prompt: `Left is a 1/4 and right is a dotted 1/8 at ${bpm} BPM. How far apart are their first repeats?`,
        options: [ms(beatsToMs(0.25, bpm)), ms(beatsToMs(0.5, bpm)), ms(beatsToMs(0.125, bpm)), ms(beatsToMs(1, bpm))],
        explain: 'One beat minus three quarters of a beat leaves a quarter of a beat.',
      }),
    },

    // Level 4: how the record was made.
    { id: 'l4-unit', level: 4, prompt: 'Which delay unit is The Edge best known for on The Joshua Tree?', options: ['Korg SDD-3000', 'Roland RE-201 Space Echo', 'Binson Echorec', 'Boss DD-3'], explain: 'The SDD-3000 rack delay is the unit usually credited for his Joshua Tree sound.' },
    {
      id: 'l4-nine-32', level: 4,
      make: ({ bpm }) => ({
        prompt: `How long is 9/32 at ${bpm} BPM?`,
        options: [ms(beatsToMs(1.125, bpm)), ms(beatsToMs(0.75, bpm)), ms(beatsToMs(1, bpm)), ms(beatsToMs(1.5, bpm))],
        explain: '9/32 of a bar is 1.125 beats: 1.125 × 60,000 ÷ BPM.',
      }),
    },
    { id: 'l4-eighths', level: 4, prompt: 'What does The Edge play against the dotted 1/8 delay?', options: ['Straight eighth notes', 'Triplets', 'Whole notes', 'Sixteenth notes'], explain: 'Straight eighths plus dotted-eighth repeats fill in a steady run of sixteenths.' },
    { id: 'l4-modulation', level: 4, prompt: 'The original delays had a little modulation. Which Logic plugin could add that after Stereo Delay?', options: ['Chorus', 'Compressor', 'Channel EQ', 'Noise Gate'], explain: 'Modulation gives the repeats a slight shimmer, which a Chorus adds.' },
    { id: 'l4-right-side', level: 4, prompt: 'In the fan analysis, which side carries the dotted 1/8 repeat?', options: ['Right', 'Left', 'Both equally', 'Neither'], explain: 'It hears about 3/16 (a dotted 1/8) mostly on the right and a longer 9/32 on the left.' },

    // Level 5: any tempo.
    {
      id: 'l5-triplet-ms', level: 5,
      make: ({ bpm }) => ({
        prompt: `At ${bpm} BPM, how long is a 1/8 triplet delay?`,
        options: [ms(beatsToMs(1 / 3, bpm)), ms(beatsToMs(0.5, bpm)), ms(beatsToMs(0.25, bpm)), ms(beatsToMs(2 / 3, bpm))],
        explain: 'Three 1/8 triplets fit in one beat, so each is a third of a beat.',
      }),
    },
    { id: 'l5-triplet-count', level: 5, prompt: 'A 1/8 triplet delay fits how many repeats into one beat?', options: ['3', '2', '4', '6'], explain: 'Triplets split the beat into three.' },
    {
      id: 'l5-half-ms', level: 5,
      make: ({ bpm }) => ({
        prompt: `At ${bpm} BPM, how long is a 1/2 delay?`,
        options: [ms(noteMs('1/2', bpm)), ms(noteMs('1/4', bpm)), ms(noteMs('1/4.', bpm)), ms(noteMs('1/1', bpm))],
        explain: 'A 1/2 is two beats: 2 × 60,000 ÷ BPM.',
      }),
    },
    { id: 'l5-faster', level: 5, prompt: 'If the tempo goes up, what happens to a synced dotted 1/8 delay time in ms?', options: ['It gets shorter', 'It gets longer', 'It stays the same', 'It switches off'], explain: 'A faster tempo means shorter beats, so every synced delay gets shorter.' },
    { id: 'l5-formula', level: 5, prompt: 'Which formula gives one beat in milliseconds?', options: ['60,000 ÷ BPM', 'BPM ÷ 60', '1,000 ÷ BPM', 'BPM × 60'], explain: 'There are 60,000 ms in a minute, shared between the beats.' },
  ],
};
