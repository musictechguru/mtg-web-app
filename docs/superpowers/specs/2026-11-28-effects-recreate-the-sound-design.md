# Effects trainer: "Recreate the sound" tasks — design

Date: 28 November 2026. Status: draft, waiting for Thor's approval.
Scope of this build: the task system, one model task (Delay, using Logic's Stereo Delay), and a rewritten reusable prompt for adding further effects.

## 1. Intent and why

Today the Effects trainer (`public/student-toolkit.html#fx`) has a name-the-effect quiz and a basic effects rack. Students learn to recognise effects, but they never have to set one up to a goal.

Thor wants hands-on, exam-relevant practice:

- The student hears the effect on a famous record (a YouTube clip at a set timestamp).
- They recreate it on a dry sound, using a panel that mirrors the Logic Pro plugin they'd use in class.
- The app marks the attempt against target values with tolerances.
- Every pass ends with a **Quick-Fire 5**: five quick multiple-choice questions against a countdown, on the task just done. It uses the quick, beat-the-clock style students liked in the Logic Shortcuts game, and ties what they heard to what the exam asks.
- Each task is tagged to the Edexcel A-level Music Technology (9MT0) spec.

Thor also wants to add new effects again and again with a reusable prompt, in Antigravity or Claude Code. So this build must turn "add an effect" into a small, well-defined job. Its main output is the engine, one fully worked example, and a prompt that points at that example.

Order agreed with Thor: Effects first (this design), then Compressor tasks (a separate project that reuses the engine and Quick-Fire 5), then Quick-Fire 5 on the Mix trainer.

## 2. Who it's for

- **Students** (9MT0, Year 12–13). They use phones, school computers and home laptops, either inside the MTG app (an iframe at `/student-toolkit.html?embed=1#fx`, see `src/components/StudioTrainerFrame.jsx`) or on the standalone `/student-toolkit` page. The Effects trainer is a premium item in the app sidebar (`src/App.jsx`, `STUDIO_TRAINERS`).
- **Thor** writes and checks tasks: YouTube links, timestamps, facts, and the go-live decision.

## 3. Goals

1. A new **"Recreate the sound"** mode in the Effects trainer that lists the available tasks.
2. A task screen with these parts:
   - **Hear it:** an embedded YouTube clip starting at the task's timestamp, plus a one-line "listen for". If the clip can't load, a fallback appears.
   - **Match it:** the dry source plays through a hidden plugin setting (the "mystery"). The student uses a Mystery/Yours switch, a panel that mirrors the Logic plugin, and a Submit button. Marking combines exact-match and tolerance parameters. A hint appears after two misses.
   - **Five levels**, each unlocked by passing the one before.
   - A **"How it was done"** reveal after each pass.
   - A **Quick-Fire 5** after each passed level.
   - The task's **spec tag** on show.
3. A **Stereo Delay** panel and sound engine that mirror Logic Pro 13's Stereo Delay: the same control names, units, menu options and behaviour.
4. A **task file format** and a **plugin interface**. Adding an effect then means one plugin file (only if the plugin is new) and one task file.
5. **Draft/live status:** a task stays hidden from students until Thor has checked its facts and link.
6. A **checking script** that validates every task file, so a prompt-generated task can be checked before it goes live.
7. The **reusable prompt rewritten** to target the real files, with the U2 task as its worked example.
8. **Progress saved on the device** (localStorage, `mtg_` keys), like the other trainers.

## 4. Non-goals (not in this build)

- Compressor goal tasks. They come next, as their own project.
- Quick-Fire 5 on the Compressor and Mix trainers. The module is built so they can use it later.
- Sending results to Supabase or the Teacher Dashboard. Scores stay on the device for now; Thor agreed.
- The other effects: reverb, chorus, flanger, phaser, tremolo, and the second delay task (Elvis slapback). They get added afterwards with the reusable prompt. The first prompt run is a good test of the prompt.
- Bus and send routing. That belongs in the Mix trainer; a task may link to it.
- A separate timed mode. Quick-Fire 5 replaces it.
- Changing the existing Effects Trainer quiz or the Effects rack.

## 5. Anti-goals (this counts as a failure even if it technically works)

- Teaching wrong Logic names, values or behaviour.
- Unchecked facts reaching students: gear, tempos, timings, dates.
- Breaking or changing any existing trainer.
- A layout that only works on desktop. It must work at 375 px wide.
- Copying Apple's plugin artwork. The panel mirrors Logic's layout and names, not its graphics.
- Unfair marking: tolerances so tight that matching by ear is luck, or so loose that guessing passes.

## 6. Constraints

- **Where it lives.** The trainers are one self-contained page, `public/student-toolkit.html` (about 200 KB of plain HTML, CSS and JS). There is no build step: Vite copies `public/` as it is. All current audio is synthesised with the Web Audio API, and nothing loads audio files.
- **No access to the page's helpers.** The page's helpers (`ac()`, `stopAll()`, `current`, `store`, `esc`, `$`, `shuffle`, `pick`, `playBuffer`, `fxSource`) live inside a block scope in the inline script, starting at line 389. New files can't reach them unless the page exposes a small API.
- **Stopping sound.** Switching tools calls `stopAll()` (in `route()`), which stops whatever is registered in `current`. New playback must register there so it stops cleanly.
- **The Effects mode switch has two states.** `.seg.mode[data-for="fx"]` toggles `#fxTrain` and `#fxRef` with a true/false flip. A third mode needs that handler extended.
- **YouTube can't be part of the A/B.** Its audio can't be processed or level-matched, because it plays in a cross-origin iframe. The A/B is therefore Mystery vs Yours on the same dry source, and the YouTube clip is the "hear it" reference.
- **YouTube may not load.** Some school networks block it, and some official videos have embedding turned off.
- **Nested iframe permissions.** The app's trainer iframe has `allow="autoplay; fullscreen"`. A nested YouTube player may also need `encrypted-media` and `picture-in-picture`.
- **JSON caching.** `vercel.json` caches `.json` files for a day (and serves stale for up to seven), so task files should not be `.json`.
- **Gaps in Apple's docs.** Apple's Logic Pro 13 guide for Stereo Delay lists the controls and the Input and Routing menu options. It does not list the Note menu values, the control ranges, the Deviation units, or what each Routing preset sets. Logic Pro 13.0 is installed on Thor's Mac, so these can be read off the real plugin.
- **Testing.** There's no test framework in `package.json`. Node 24 is installed, and `node --test` needs no new dependencies.

## 7. Approaches considered

| | Approach | Trade-offs |
|---|---|---|
| A | Everything inside `student-toolkit.html`, like the other trainers | Stays one file. But the page keeps growing, every new effect means editing a 200 KB file with task content mixed into code, and that's exactly where a generated change is most likely to break another trainer. |
| **B** | **The page plus small separate files** (engine, plugin files, task files) | A new effect is one plugin file plus one task file, set next to the Delay ones. A script can validate tasks. Other trainers are untouched, and the look and audio engine stay consistent. The toolkit stops being a single file, so the Claude artifact copy of it would need the extra files too. |
| C | Rebuild as React components in the main app | Easiest route to the Teacher Dashboard. But it's the biggest job, the toolkit's audio code would have to be ported, and it would look and behave differently from the other trainers. Teacher reporting isn't wanted yet. |

**Chosen: B.** This was my call, since Thor handed over the how. It's what makes the reusable prompt work, and it can still report to the Teacher Dashboard later by sending results from the iframe to the app.

## 8. What's been decided

### Decided by Thor

- Effects first, with Delay as the model task.
- The task flow, as played back and approved ("Looks right"):
  1. **Hear it:** the YouTube clip from Thor's timestamp, plus a listen-for line. If YouTube is blocked, show the song title and timestamp instead.
  2. **Match it:** a dry clean-guitar line, made in the browser at the song's tempo with a click, plays through a hidden Stereo Delay setting. The student switches between Mystery and Yours, sets the panel and submits. The note value must match exactly; Feedback and Output Mix must be within ±10%.
  3. **Pass:** "How it was done" reveal, then Quick-Fire 5, then the next level unlocks.
  4. **Levels:**
     - (1) one loud dotted-quaver delay;
     - (2) quieter, and the student has to tell 1/8, dotted 1/8 and 1/4 apart;
     - (3) left and right set differently;
     - (4) The Edge's actual setup;
     - (5) a random tempo or a random sound.
- From Thor's notes:
  - Thor fills in the YouTube URL and start time.
  - The reveal covers the original gear, why it was used, and how the Logic plugin recreates it.
  - Every task carries a spec tag.
  - Use only real Logic parameter names, units and value options.
  - The dry source is never the original recording: either Thor's stem or a sound the app generates.
  - Play a click wherever the effect is tempo-related.
  - Check figures against the originals before they go live.
  - Keep the styling and scoring consistent with the existing trainers.
- Answers to the design review (28 Nov):
  - **Quick-Fire 5 runs after every level the student passes.** Each task's bank therefore needs about 25 questions, at least 5 tagged to each level, so one run-through doesn't repeat questions.
  - **The Claude artifact copy of the toolkit is retired.** `public/student-toolkit.html` in the repo is the only source from now on. The build updates `docs/STUDENT_TOOLKIT_HANDOVER.md` to say so. The artifact itself is left as it is.
  - **U2 figures.**
    - Levels 1–3 use Thor's figures: a dotted 1/8 at 125 BPM (about 360 ms), at the same level as the dry signal. They match Thor's homework sheet and Studio Effects slide.
    - Level 4 teaches the two-delay setup from the amnesta.net fan analysis, credited to it. The analysis measured it at 129 BPM, so level 4 uses its note fractions at the task's own tempo: about 3/16 (a dotted 1/8) on the right and 9/32 on the left, with about 70% and 50% delay level and 1–2 repeats and 1 repeat. At 125 BPM that's about 360 ms right and 540 ms left.
    - Everything stays draft until Thor checks it.
- Quick-Fire 5 rules, from Thor's notes:
  - Five questions, 10 seconds each.
  - Multiple choice or tap only, no typing.
  - A score out of 5, with the correct answer and a one-line explanation for each miss.
  - A bank of at least 15 questions per task, so retries vary.
  - The questions cover what the parameters do, calculations (such as ms at a BPM), comparing settings, the Logic plugin's name, and how the reference track's effect was made.

### My calls, already shown to Thor in the playback

- **Panel:** it uses Apple's Logic Pro 13 control names and menu options, laid out like Logic's: knobs where Logic has knobs, sliders where it has sliders, menus and buttons likewise. It's drawn in the toolkit's own style.
- **Draft tasks** are hidden from students until Thor checks them.
- **Sounds** are synthesised in the browser by default, because level 5 needs random tempos. A task may name an audio file instead.
- **Scores** stay on the device.

### My calls that are new in this document (Thor, please check these while reading)

1. **Naming and placement.** The new mode is called "Recreate the sound" and sits first in the Effects trainer's mode switch, with "Trainer" and "Effects rack" unchanged after it. The page opens on the Recreate mode.
2. **The model answer is generated live** from the hidden setting, rather than stored as an audio file. This changes Thor's prompt, which said to store a processed version. The Mystery and Yours have to go through the same sound engine. If the Mystery were a bounce from Logic and Yours ran through the browser engine, even a perfect match would still sound slightly different, and the student could never match it. Live generation also loads nothing extra and works with random tempos.
3. **Quick-Fire 5 after each passed level** (Thor confirmed this in the review). It doesn't block the next level; its score is saved for each level. Students can retake it from the level's results. Each run draws questions tagged to that level first, plus generated calculation questions, and avoids ones already seen in this run-through.
4. **After a pass,** the mystery settings appear next to the student's, so they can see what they got close to.
5. **Hints.** After two misses on a level, the hint names each marked control that's off and which way, for example "Right Delay Time: too long" or "Feedback: too many repeats". It adds the task's own hint text if it has one. Attempts are unlimited and counted.
6. **Tolerances.**
   - A percentage control passes within **10 points** of the target on its 0–100 scale. This is my reading of Thor's "±10%": a relative ±10% (for example ±3 on a target of 30%) would be too tight to judge by ear.
   - A delay time typed in ms passes within **±5 ms**, from Thor's note.
   - A Low or High Cut passes within about **a third of an octave**.
   - The builder may tune these by listening, but they must stay fair (see the anti-goals).
7. **Drafts are visible** on localhost or with `?drafts=1` in the URL, so Thor can check a draft on the live site before switching it to live.
8. **YouTube player.** It uses the privacy-enhanced player (youtube-nocookie.com), because the users are students, and starts at the task's timestamp. If the player hasn't loaded after about 8 seconds, or reports an error, it shows the song and artist with a "Listen on YouTube from 0:xx" link. The trainer iframe in the app gets `encrypted-media; picture-in-picture` added to its `allow` list.
9. **Level 4 (The Edge's setup)** follows Thor's review answer: the fan analysis's two-delay setup, at the task's own tempo (see "Answers to the design review" above). The analysis says the original also had modulation, which Stereo Delay doesn't have, so the reveal says so and names what would add it. All these figures stay marked "to check" until Thor confirms them.
10. **Reading the real plugin.** During the build, the builder reads the missing values off Logic Pro 13: the Note menu values, the control ranges, the Deviation units, what each Routing option sets, and whether the dry signal passes at full level. This uses screen access to Logic, which Thor approves when asked. If Thor would rather not allow screen access, Thor supplies the values instead.
11. **Timer.** Quick-Fire 5 has a "More time" option (15 seconds per question) for students who have extra-time arrangements. The default stays at 10 seconds.
12. **The name "Quick-Fire 5"** stays as Thor wrote it, even though the main app has a separate "Quick Fire Daily 5". They live in different places and do different jobs.
13. **How closely the sound must match Logic.**
    - Names, menu options, ranges and units must be exactly as Logic 13 shows them.
    - Repeat timing must be exact.
    - Repeat level and tone must be close enough that the same settings sound the same in a side-by-side listen.
    - To check this, the builder (with Thor's OK for screen access at the start of the build) makes a scratch Logic project outside Thor's own projects. It bounces a click through Stereo Delay at a handful of settings, then compares against the browser engine's offline render. The bounces show whether the dry signal passes at full level, how Feedback % and Output Mix % turn into gain, and where the cut filters sit and how steep they are.
    - If Thor declines screen access, the builder writes a short checklist for Thor to run in Logic, and the panel waits for those values.
14. **Numbers come from the task's tempo field.** Generated Quick-Fire questions and the reveal text take ms and BPM figures from the task's tempo, rather than writing them in. If a figure is corrected later, it's a one-line change.
15. **Values the prompt can't verify.** When the reusable prompt runs in a tool that can't see Logic, such as Antigravity, it marks any plugin value it couldn't confirm as unverified. The checking script lists every unverified value, and a task can't be switched to live while any remain.

## 9. Task file format (outline)

Each task is a small ES module in `public/toolkit/tasks/` that exports one object. The builder settles the exact field names; these are the fields it must cover.

- `id`, `status` (`"draft"` or `"live"`), `checked` (who and when, filled in by Thor).
- `effect` (for example "Delay"), `plugin` (the plugin id, for example `"stereo-delay"`), `title` (for example "Match the Delay").
- `reference`:
  - `artist`, `song`, `year`;
  - `youtubeId` and `start` (in seconds), both blank until Thor fills them in;
  - `listenFor` (one line).
- `specTag`: the components (C3, C4) and the 9MT0 wording. The builder takes the wording from the specification's subject content, under the area of study "Recording and production techniques for both corrective and creative purposes".
- `source`: the default dry sound. Either a synth source (with id and options) or an audio file (with URL), plus its BPM.
- `levels[5]`. Each level has:
  - `name` and `brief`;
  - an optional source or BPM override, or "random" within given bounds;
  - `target` (the hidden setting);
  - `exact` (parameter ids that must match exactly, 1–2 of them);
  - `tolerance` (1–2 parameter ids with amounts);
  - `locked` (controls fixed for this level, such as Tempo Sync on for levels 1–3);
  - optional `hint` text.
- `reveal`: the original gear and technique and why it was used, how the Logic plugin recreates it, and sources (links).
- `quickfire`: about 25 entries, with at least 5 tagged to each level (an entry may also be tagged "any level"). Each entry is either a fixed question (prompt, four options, the correct one, a one-line explanation) or a generated question, where numbers change each time (for example "At {bpm} BPM, how long is a 1/4 delay?").

## 10. Plugin interface (outline)

Each plugin is an ES module in `public/toolkit/plugins/` providing:

- `id`, `name` exactly as Logic names it ("Stereo Delay"), and the Logic menu path ("Delay > Stereo Delay").
- The parameter list. Each parameter has:
  - an id and a label exactly as Logic labels it;
  - a control type (knob, slider, menu, button or field);
  - a unit, range, step, menu options and default value;
  - whether it is per-channel (Left/Right).
- A way to build the sound engine on an AudioContext. It takes an input and an output, and updates its parameters live without clicks.
- Panel layout, in Logic's grouping: Stereo Delay has Left and Right channel sections, then the Global and Output Mix section.
- Plain-English describers for hints and reveals (for example, turning a note value into milliseconds at a BPM).

Stereo Delay's controls, as named in Apple's Logic Pro 13 guide:

- **Per channel (Left and Right):**
  - Input (Off, Left, Right, L + R, L − R)
  - Delay Time knob and field
  - Note
  - Deviation
  - ÷2 and ×2
  - Low/High Cut
  - Feedback
  - Feedback Phase
  - Crossfeed Left to Right / Right to Left
  - Crossfeed Phase
- **Global and Output Mix:**
  - Routing (Customized, Straight, Crossfeed, 90/10, 10/90, Ping Pong L/R, Pan L/R, Rotate L/R)
  - Tempo Sync
  - Stereo Link
  - Output Mix (Left, Right)

The Routing options must behave as they do in Logic. The builder checks in Logic 13 what each one sets.

## 11. Where things go (proposed)

- `public/toolkit/recreate.js`: the Recreate mode, the task list and the task runner (Hear it, Match it, levels, reveal).
- `public/toolkit/quickfire.js`: Quick-Fire 5, built to be shared with the Compressor and Mix trainers later.
- `public/toolkit/marking.js`: pure logic (marking, tolerances, note values to ms, hint text, Quick-Fire draws). No DOM, so Node can test it.
- `public/toolkit/plugins/stereo-delay.js`.
- `public/toolkit/tasks/index.js` (the task list) and `public/toolkit/tasks/delay-u2-streets.js`.
- `scripts/check-fx-tasks.mjs`: validates every task against its plugin. It checks that the fields exist and that targets use real parameters with valid values. It checks for five levels, 1–2 exact and 1–2 tolerance parameters, and at least 5 Quick-Fire entries for each level, each with four options and a valid answer. It also checks the YouTube id format when one is filled in, and lists any plugin values still marked unverified (see call #15). Run with `node scripts/check-fx-tasks.mjs`.
- Small edits to `public/student-toolkit.html`: the mode button and container, exposing the helpers the new files need, and loading `toolkit/recreate.js` as a module.
- Small edit to `src/components/StudioTrainerFrame.jsx` (the `allow` list).
- `docs/effects-task-prompt.md`: the rewritten reusable prompt (with EFFECT, LOGIC PLUGIN and REFERENCE TRACK lines at the top).

## 12. Testing

- **Pure logic:** marking, tolerances, note values to ms, hint text, Quick-Fire draws and task validation, tested with `node --test` (no new dependencies).
- **Sound engine:** checked with offline renders in the browser. Delay times land at the right ms for each note value and BPM. Each repeat drops by the feedback amount. Left and right are independent. The cut filters and Routing behave as in Logic.
- **Manual run-through:**
  - Desktop and 375 px.
  - Inside the app's iframe and standalone.
  - YouTube fallback (blocked or missing id).
  - Draft hiding.
  - Sound stops when switching tools.
  - The other trainers unchanged.

## 13. Left to the builder

- The exact visual layout and CSS within the toolkit's style, and how the knob control is built. It must be keyboard-accessible and work by touch.
- The synth sources: a clean guitar line at any tempo (the toolkit already has a Karplus-Strong pluck in `fxSource('riff')`), and the click.
- Sound-engine details, such as where the cut filters sit and how crossfeed and routing work, as long as the behaviour matches Logic.
- File, function and field names, and how the page's helpers are exposed.
- The exact settings for levels 2, 3 and 5 within the agreed descriptions.
- The U2 Quick-Fire bank (about 25 questions, at least 5 per level), the generated question types, and the U2 reveal text, all with sources, staying "draft" until Thor checks them.
- Tuning tolerances by listening.

## 14. Thor's to-do (doesn't block the build)

- Confirm the YouTube clip and pick a start time for "Where the Streets Have No Name". The draft reuses the video already embedded in Thor's Studio Effects slide (`public/interactive-slide-studio-effects.html`, YouTube id `GzZWSrr5wFI`), with the start time left blank.
- Check the reveal and the level 4 figures, then mark the task live. The sources disagree:
  - Thor's delay homework sheet and Studio Effects slide say a dotted 1/8 at "~360ms at 125 BPM", mixed 50/50 with the dry signal, on a Korg SDD-3000 (the homework adds the EHX Deluxe Memory Man).
  - Thor's WordPress delay page says "~375ms".
  - The amnesta.net fan analysis says 129 BPM, with about 352 ms on the right and about 523 ms on the left.
- Approve screen access to Logic Pro when asked, or supply the Stereo Delay values directly.

## 15. Thor's original reusable prompt

Thor wrote this for Antigravity. The rewrite (Goal 7) must keep every instruction in it, except where this design deliberately changes one. There are two such changes: the model answer is rendered live, not stored (call #2), and the Quick-Fire bank is about 25 questions, at least 5 per level, not 15 (Thor's review answer). It must work in both Antigravity and Claude Code. Thor's note on it: "You can reuse the same template for the compressor trainer too: set `EFFECT: Compression` and `LOGIC PLUGIN: Compressor`."

```
EFFECT: [e.g. Reverb]
LOGIC PLUGIN: [e.g. ChromaVerb]
REFERENCE TRACK: [Artist – Song, YouTube URL, timestamp]

Build a new task for the Effects Trainer in the MTG app (Edexcel A-level Music Technology revision), using the EFFECT, LOGIC PLUGIN and REFERENCE TRACK above. Follow the same structure as the existing Delay task.

1. HEAR IT
- Embed the YouTube reference at the given timestamp.
- Add one line explaining what to listen for in the effect.
- The original audio is for reference only and is never processed in the task.

2. SOURCE SOUND
- Use a dry sound that is NOT the original recording: either an uploaded stem (Thor's) or a sound the app generates.
- Pick a source that makes this effect easy to hear (e.g. a short single hit for time-based effects, a sustained note for modulation effects).
- Play a click track at a set BPM wherever the effect is tempo-related.

3. MATCH IT (ear-training challenge)
- The app processes the source through a HIDDEN setting of the LOGIC PLUGIN.
- The student identifies the setting by ear, recreates it on the dry source using a UI that mirrors the Logic plugin, then A/B compares and submits.
- Use only real LOGIC PLUGIN parameter names, units and value options, as they appear in current Logic Pro.
- Choose the 1–2 most important parameters for this effect as the "must match exactly" values (e.g. synced note value, room type, LFO rate), and 1–2 more to be matched within a tolerance range (e.g. ±10%).
- Give a hint after two wrong attempts.
- Provide 5 difficulty levels, progressing from simple/obvious settings to subtle ones, then left/right or combined parameters, then a random BPM or random source.

4. QUICK-FIRE 5
- After each task, ask 5 quick questions on a countdown timer (10 seconds each).
- All questions must relate directly to the task just completed: what the parameters do, calculations (e.g. ms at a given BPM), comparing settings, the Logic plugin name, and how the reference track's effect was created.
- Multiple choice or tap answers only, no typing.
- Show a score out of 5, then the correct answer plus a one-line explanation for any that were missed.
- Draw the questions from a bank of at least 15 per task so retries vary.

5. MODEL ANSWER AND REVEAL
- Store a correctly processed version of the same dry source for A/B comparison.
- Add a short "how it was done" reveal: the original gear or technique on the reference track, and how the LOGIC PLUGIN recreates it.

6. TAGGING
- Tag the task with the relevant Edexcel A-level Music Technology spec area.
- Keep the styling, UI and scoring consistent with the existing trainers (compressor, effects, mix).

Output: the task data (settings, levels, question bank) as a structured config the app can load, then any UI changes needed.
```
