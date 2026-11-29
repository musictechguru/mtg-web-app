# Reusable prompt: add an Effects "Recreate the sound" task

Fill in the three lines at the top. Then paste the whole block into Antigravity or Claude Code, opened at the root of the `mtg-web-app` repo. Each run builds one task. Every new task starts as a draft: students only see it after Thor has checked it and set it live (see `docs/STUDENT_TOOLKIT_HANDOVER.md`).

```
EFFECT: [e.g. Reverb]
LOGIC PLUGIN: [e.g. ChromaVerb]
REFERENCE TRACK: [Artist – Song, YouTube URL, timestamp]

Build one new task for the Effects trainer's "Recreate the sound" mode in the MTG app (Edexcel A-level Music Technology revision), using the EFFECT, LOGIC PLUGIN and REFERENCE TRACK above.

Before you start, read these files. They are the worked example and the rules, so copy their structure:
- public/toolkit/tasks/delay-u2-streets.js: a complete task (U2, Logic's Stereo Delay).
- public/toolkit/plugins/stereo-delay.js: a complete plugin (controls, maths and sound engine).
- public/toolkit/core/validate.js: every rule a task has to pass.
- docs/superpowers/specs/2026-11-28-effects-recreate-the-sound-design.md: why it works this way.

0. THE LOGIC PLUGIN (only if public/toolkit/plugins/ has no file for it yet)
- Create a plugin file in public/toolkit/plugins/, named after the plugin id. It must have the same exports as public/toolkit/plugins/stereo-delay.js:
  - id, name, menuPath and logicVersion;
  - params, where each has id, label, channel, control, unit, min, max, step, options, default, verified, and showWhen if needed;
  - pairs, layout, grid if the plugin syncs to tempo, and routingPresets ({} if it has none);
  - defaults(), paramLabel(id), format(id, value), describe(id, direction) and normalise(settings);
  - clampLoop if it has feedback;
  - provisional: a list of behaviours not yet confirmed in Logic ([] once everything is confirmed). The checker won't let a task go live while it has items, so mark each one PROVISIONAL in the code;
  - an async createEngine(ctx) that returns { input, mixInput, output, set(settings, bpm), dispose() }. mixInput is the bus after the effect but before the output limiter: the trainer's click goes there.
  Register it in public/toolkit/plugins/index.js and add tests like tests/toolkit/stereo-delay.test.mjs.
- Use only real LOGIC PLUGIN control names, units and menu options, as they appear in current Logic Pro. First write them into a reference doc in docs/logic-plugins/, named after the plugin id: the controls table, menus, ranges, defaults, and how it sounds. Then copy them into the plugin file.
- If you can see Logic Pro (screen access), read every value off the real plugin and set verified: true only for the values you read.
- If you can't see Logic, take the names from Apple's Logic Pro User Guide, set verified: false on every param, and write Thor a checklist of questions like docs/logic-plugins/stereo-delay-checklist.md.
- Never guess a value and mark it verified.
- Whatever the settings, the engine must never go past 0 dBFS or run away (see clampLoop and the output limiter in public/toolkit/plugins/stereo-delay.js).

1. HEAR IT
- Fill in reference:
  - artist, song and year;
  - youtubeId, the 11-character id from the URL;
  - start, in whole seconds, or null;
  - listenFor, one line saying what to listen for in the effect.
- The trainer embeds the clip in YouTube's privacy-enhanced player, with a fallback link.
- The original audio is for reference only and is never processed.

2. SOURCE SOUND
- Use a dry sound that is NOT the original recording. Either use a synth source from public/toolkit/core/sources.js (clean-guitar or perc, with a pattern), or use { kind: 'file', url, bpm } for one of Thor's stems in public/Audio. A stem keeps its own tempo, so a task using one can't use a random tempo.
- Pick a source that makes this effect easy to hear: a short single hit for time-based effects, a sustained note for modulation effects. If none of the synth sources suits the effect, add one to public/toolkit/core/sources.js, with tests in tests/toolkit/sources.test.mjs.
- source.bpm sets the tempo. The trainer always plays a click at that tempo, and the click never goes through the effect.

3. MATCH IT (ear-training challenge)
- Each level's target is a hidden setting of the LOGIC PLUGIN (the mystery). The trainer plays it live through the same engine as the student's settings, so there is no stored audio.
- Give 5 levels. Go from simple and obvious settings, to subtle ones, then left/right or combined controls, then a random tempo or a random source. For the last one, use random, like level 5 of the U2 task.
- Each level marks controls in two ways:
  - exact: 1–2 controls that must match exactly (for example a synced note value, a room type or an LFO rate);
  - tolerance: 1–2 more that must be close. % controls within 10 points, ms within 5, Hz within a third of an octave.
- The level's target or random must set every marked control.
- Set the task's start: where the student's panel begins, like start in the U2 task. Choose it so no marked control already matches any answer, which would let a student pass without touching it. The checker warns when one does, so finish with 0 warnings.
- Lock the controls a student shouldn't change on that level (locked), but never lock a marked control.
- Briefs never write a tempo or a ms figure. The trainer shows the tempo.
- After two misses the trainer gives "too long" or "too many repeats" style hints by itself. Add a level hint only if a general tip helps.

4. QUICK-FIRE 5
- Write about 25 questions in quickfire, with at least 5 tagged to each level (level: 1 to 5), so one run through all five levels doesn't repeat questions.
- Each question has exactly 4 options with the right answer first (options[0]), and a one-line explain.
- Cover:
  - what the controls do;
  - calculations, using make({ bpm, rng }) so the numbers follow the task's tempo;
  - comparing settings;
  - the Logic plugin's name;
  - how the reference track's effect was made.
- Multiple choice only, no typing. The trainer runs 5 questions at 10 seconds each after every passed level.

5. MODEL ANSWER AND REVEAL
- The mystery is the model answer: it is played live, not stored as a file.
- reveal has three parts:
  - reveal.original: the original gear or technique, and why it was used;
  - reveal.logic: how the LOGIC PLUGIN recreates it;
  - reveal.sources: at least one https:// link backing the facts.
  The first two can be ({ bpm }) => string functions, so figures follow the tempo.
- Hedge anything you can't source ("usually credited to…"). Never present a guess as fact.

6. TAGGING AND STATUS
- specTag has three parts:
  - components: ['C3', 'C4'] or whichever apply;
  - area: "Recording and production techniques for both corrective and creative purposes";
  - topic: a short topic.
- Set status: 'draft' and checked: { by: '', date: '' }. Never set a task live: Thor does that after checking it.
- Keep the styling, UI and scoring consistent with the existing trainers. Don't change the runner, the panel or the other trainers.

FINISH
- Add the task to public/toolkit/tasks/index.js.
- Run npm run test:toolkit and npm run check:fx-tasks. Fix every error, and every warning that a marked control already matches the starting panel.
- Report:
  - the files you created;
  - the checker's line for the new task;
  - every warning;
  - every unverified plugin value;
  - every fact you couldn't source.
```

## Compressor tasks

Thor's note said the same template would work for the Compressor trainer, with `EFFECT: Compression` and `LOGIC PLUGIN: Compressor`. It will, once the Compressor project (next on the list) has added its goal-type tasks, such as "6 dB of gain reduction on the kick". Those need a custom compressor engine, because the browser's built-in compressor adds hidden make-up gain and has no sidechain input. Until then, use this prompt for effects only.

## What changed from the original

| Thor's original instruction | Where it is now |
|---|---|
| `EFFECT`, `LOGIC PLUGIN` and `REFERENCE TRACK` header lines | Kept as they were |
| Build a new task for the Effects Trainer | Kept: one task per run, in the "Recreate the sound" mode |
| Follow the same structure as the existing Delay task | "Before you start, read these files": the Delay task now exists (`public/toolkit/tasks/delay-u2-streets.js`) |
| Embed the YouTube reference at the given timestamp | 1. HEAR IT: `reference.youtubeId` and `start`; the trainer embeds it |
| Add one line explaining what to listen for | 1. HEAR IT: `listenFor` |
| The original audio is for reference only and never processed | 1. HEAR IT, kept |
| Use a dry sound that is not the original: Thor's stem or a sound the app generates | 2. SOURCE SOUND: synth source or `{ kind: 'file' }` |
| Pick a source that makes the effect easy to hear | 2. SOURCE SOUND, kept |
| Play a click track at a set BPM wherever the effect is tempo-related | 2. SOURCE SOUND: `source.bpm`; the click always plays and never goes through the effect |
| The app processes the source through a hidden setting of the plugin | 3. MATCH IT: the level's `target` |
| The student matches it by ear on a UI that mirrors the Logic plugin, compares with A/B and submits | The trainer does this. 0. THE LOGIC PLUGIN defines the controls and layout the panel draws |
| Use only real Logic parameter names, units and value options | 0. THE LOGIC PLUGIN, plus the `verified` flags and Thor's checklist |
| 1–2 controls must match exactly, and 1–2 more within a tolerance (±10%) | 3. MATCH IT: `exact` and `tolerance`, with the units spelled out |
| Give a hint after two wrong attempts | The trainer does this automatically; an optional level `hint` adds a tip |
| 5 difficulty levels, from obvious to subtle to left/right to random | 3. MATCH IT, kept |
| After each task, 5 quick questions on a 10-second countdown | The trainer runs Quick-Fire 5 after every passed level (Thor's review answer) |
| All questions relate to the task just completed | 4. QUICK-FIRE 5: the coverage list |
| Multiple choice or tap only, no typing | 4. QUICK-FIRE 5, kept |
| A score out of 5, with the correct answer and a one-line explanation | The trainer shows them; each question's `explain` is required |
| Draw from a bank of at least 15 per task | **Changed:** about 25, at least 5 per level, so a run through all five levels doesn't repeat (Thor's review answer) |
| Store a correctly processed version of the dry source for A/B | **Changed:** the mystery is played live through the same engine, so a perfect match sounds identical (design call #2) |
| A "how it was done" reveal: original gear and how the plugin recreates it | 5. MODEL ANSWER AND REVEAL: `reveal.original`, `reveal.logic` and `reveal.sources` |
| Tag the task with the Edexcel spec area | 6. TAGGING AND STATUS: `specTag` |
| Keep styling, UI and scoring consistent with the existing trainers | 6. TAGGING AND STATUS, kept |
| Output the task data as a config, then any UI changes | The task file is the config. A new plugin file (step 0) is the only UI change |
