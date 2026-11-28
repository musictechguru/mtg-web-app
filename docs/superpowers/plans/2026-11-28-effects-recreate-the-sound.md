# Effects "Recreate the sound" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a "Recreate the sound" mode to the Effects trainer. It includes:
- a task system: hear the record, match a hidden Logic Stereo Delay setting by ear, five levels, hints, a reveal and Quick-Fire 5;
- one model task (U2, "Where the Streets Have No Name");
- a task checker;
- a rewritten reusable prompt for adding effects.

**Architecture:** `public/student-toolkit.html` stays as the shell. It gains a third Effects mode and a small helper bridge, `window.MTGToolkit`. Everything new is plain ES modules under `public/toolkit/`:
- pure logic in `core/`, tested in Node with `node --test`;
- one file per Logic plugin in `plugins/`;
- one file per task in `tasks/`;
- browser-only UI modules: panel, Quick-Fire, YouTube and the runner.

A Node script validates every task against its plugin.

**Tech Stack:** Plain JavaScript ES modules (no build step for `public/`), the Web Audio API, the YouTube IFrame Player API on the privacy-enhanced host, and Node 24's built-in test runner. No new npm dependencies.

**Spec:** `docs/superpowers/specs/2026-11-28-effects-recreate-the-sound-design.md`

## Global Constraints

- **No new npm dependencies.** `public/` has no build step, and files under `public/toolkit/` load in the browser exactly as written.
- **Pure modules stay importable by Node.** `core/`, `tasks/` and the definition half of `plugins/*.js` import nothing browser-only and touch no browser globals at import time.
- **The existing trainers must behave exactly as before:** ear, comp, mix, gate, synth, samp, the fx Trainer quiz, the fx Effects rack, delay, freq, terms and keys.
- **Logic names are copied, never invented.** Control names, menu options, units and ranges must be exactly as Logic Pro 13.0 shows them, as recorded in `docs/logic-plugins/stereo-delay.md` (Task 1).
- **Look:** use only the toolkit's colour tokens and classes.
  - Tokens: `--bg --panel --panel2 --ink --mute --line --blue --gold --ok --bad --purple`.
  - Classes: `.card .row .ctl .seg .tg .msg .small .badge .answers .meter .stats .big`.
  - Don't copy Apple's plugin artwork.
- **Phones and keyboards:** it must work at 375 px wide with no horizontal scroll, and every control must work by touch and by keyboard.
- **Progress** goes through the toolkit's `store` under `rec_<taskId>` (so the saved key is `mtg_rec_<taskId>`).
- **Drafts** (status `"draft"`) show only when the hostname is `localhost`, `127.0.0.1` or `[::1]`, or ends in `.localhost`, or when the URL has `drafts=1`.
- **YouTube** uses the `https://www.youtube-nocookie.com` host. If the player isn't ready after 8000 ms, or reports an error, fall back to a "Listen on YouTube from m:ss" link.
- **Quick-Fire 5:**
  - 5 questions, 10 s each, or 15 s with "More time";
  - 4 options, answered by tapping;
  - a score out of 5, with the correct answer and a one-line explanation for every miss;
  - offered after every passed level, and it never blocks the next level.
- **Marking:**
  - Exact keys must be equal; numbers count as equal within 1e-6.
  - Tolerances are written in each level: % within ±10 points, ms within ±5 ms, Hz within 1/3 octave.
  - A hint appears after 2 misses on a level.
- **Task files are `.js`, not `.json`,** because `vercel.json` caches `.json` for a day.
- **Briefs and labels never hard-code a tempo or a ms figure.** The runner shows the tempo, and anything numeric is computed from the level's BPM.
- **Where the work happens:** branch `feat/fx-recreate-the-sound`, in a worktree made with superpowers:using-git-worktrees.
  - Copy in the untracked files `docs/superpowers/specs/2026-11-28-effects-recreate-the-sound-design.md`, this plan and `docs/STUDENT_TOOLKIT_HANDOVER.md`.
  - Symlink `node_modules` from the main checkout so Vite runs.
  - Never push.
  - Commit steps run only if Thor has agreed to local commits.
  - Never commit `.claude/launch.json`.

## Review Focus

1. **Runaway feedback or loud spikes on headphones.** No combination of controls may grow without bound or go past 0 dBFS, including Feedback 100% with Crossfeed 100% and both Phase buttons on. Tested by: Task 3 `clampLoop` and Task 4's max-settings render.
2. **Ghost audio and timers after leaving.** Switching tool tab, switching Effects mode or changing level must stop the loop, pause the clip and cancel any Quick-Fire countdown. Tested by: Task 11, steps 6 and 7.
3. **Audio on iPhone and iPad.** The Play tap handler must call `api.ac()` synchronously before any `await`, and the page shows the same silent-switch tip as the other trainers. Tested by: Task 11, step 5.
4. **Phone width and touch knobs.** At 375 px the panel stacks into one column, and knobs drag without scrolling the page (`touch-action: none`). Tested by: Task 9, step 4.
5. **Storage blocked** (private browsing, managed school browsers). The trainer still works for the session and unlocks levels in memory. Tested by: Task 7, `progress survives a throwing store`.

## File map

New:
- `public/toolkit/core/music.js`: note values, beats and ms, with UK note names.
- `public/toolkit/core/marking.js`: compares values, marks an attempt and writes hint lines.
- `public/toolkit/core/levels.js`: resolves a level, including its random values, into a concrete BPM, source and target.
- `public/toolkit/core/sources.js`: deterministic synth sources (clean guitar, perc) and the click, as Float32Arrays.
- `public/toolkit/core/quickfire.js`: resolves and draws Quick-Fire questions.
- `public/toolkit/core/validate.js`: validates a task against its plugin.
- `public/toolkit/core/progress.js`: per-task progress with an in-memory fallback.
- `public/toolkit/core/visibility.js`: draft visibility.
- `public/toolkit/plugins/stereo-delay.js`: the Stereo Delay definition and its `createEngine`.
- `public/toolkit/plugins/index.js`: the plugin registry.
- `public/toolkit/tasks/delay-u2-streets.js` and `public/toolkit/tasks/index.js`.
- `public/toolkit/panel.js`: the plugin panel UI.
- `public/toolkit/quickfire.js`: the Quick-Fire 5 UI.
- `public/toolkit/youtube.js`: the clip player with its fallback.
- `public/toolkit/recreate.js`: the mode and the task runner.
- `public/toolkit/recreate.css`: panel and runner styles.
- `scripts/check-fx-tasks.mjs`: the CLI task checker.
- `tests/toolkit/*.test.mjs`: Node tests.
- `tests/toolkit/fixtures/`: test fixtures.
- `tests/toolkit/browser/engine-check.js`: a browser check script. It lives outside `public/` so it never deploys.
- `docs/logic-plugins/stereo-delay.md`: the Logic 13 reference (Task 1).
- `docs/effects-task-prompt.md`: the rewritten prompt.

Modified:
- `public/student-toolkit.html`: the `<head>` link, the fx markup at lines 289–291, `stopAll` at line 451, the mode switch at line 948, the bridge before `route();` at line 1160, and a module tag after `</script>` at line 1162.
- `src/components/StudioTrainerFrame.jsx`: the iframe `allow` list.
- `package.json`: two scripts.
- `docs/STUDENT_TOOLKIT_HANDOVER.md`.

Shared shapes used by several tasks:
- **`Settings`** is a flat object keyed by param id, for example `{ tempoSync: true, stereoLink: true, routing: 'Straight', 'L.delaySync': 0.75, 'R.delaySync': 0.75, 'L.feedback': 30, ... }`.
- **A pair key** is one name for both sides of a control: `'delaySync'` means `['L.delaySync', 'R.delaySync']`, via `plugin.pairs`.
- **`Level`** (in a task file) is `{ name, brief, target: Partial<Settings>, exact: string[], tolerance: Record<string, number>, locked: string[], random?: Record<string, any>, source?: { id, pattern }, hint?: string }`. Keys in `exact`, `tolerance` and `random` may be param ids or pair keys.
- **`ResolvedLevel`** is `{ bpm, source: { id, pattern }, target: Settings, exact: string[], tolerance: Record<string, number>, locked: string[], hint?: string }`.

---

### Task 1: Read Stereo Delay off Logic Pro 13

**Files:**
- Create: `docs/logic-plugins/stereo-delay.md`
- Scratch, not in the repo: test WAVs, a scratch Logic project, bounces and the analysis script, all in the session scratchpad.

**Interfaces:**
- Produces: `docs/logic-plugins/stereo-delay.md`, with these numbered sections, which Tasks 3, 4, 8 and 9 encode:
  1. A controls table: Logic's exact name, control type, per-channel or global, unit, min, max, default and step. It covers every control on the main panel; Extended Parameters are noted but left out.
  2. The Note menu options, verbatim and in order. Also how the Delay Time knob steps when Tempo Sync is on, how a synced value is displayed (exact text), and what the note and dot buttons around the knob select.
  3. The Deviation field's unit and range.
  4. What ÷2 and ×2 do, with Tempo Sync on and off.
  5. For each Routing option, the Input, Feedback, Crossfeed and Phase values it sets, and whether a manual change switches Routing to Customized.
  6. What Stereo Link does when the two sides differ.
  7. Measurements:
     - the dry level at defaults;
     - the Output Mix law (wet gain in dB at 0, 25, 50, 75 and 100);
     - the Feedback law (per-repeat gain at 25, 50 and 100);
     - the Crossfeed law;
     - whether Low and High Cut sit inside the feedback loop, and their slope;
     - the maximum Delay Time.
  8. Logic version, date and method.

- [ ] **Step 1: Ask for screen access.** Call `request_access` for "Logic Pro". If Thor declines:
  - write `docs/logic-plugins/stereo-delay-checklist.md`, with sections 1–7 above as questions for Thor;
  - mark every param `verified: false` in Task 3;
  - carry on with Tasks 2, 5, 6, 7 and 10 while waiting;
  - fill this doc when Thor's answers arrive.
- [ ] **Step 2: Make the test files.** In the scratchpad, a Node script writes `impulse.wav` (44.1 kHz, 24-bit, mono, 6 s, one sample of 0.5 at 0.1 s) and `burst.wav` (the same format, with 50 ms of white noise at 0.1 s, peak 0.5).
- [ ] **Step 3: Read the plugin.**
  - Create a new empty project saved in the scratchpad; never open Thor's projects.
  - Set the tempo to 125, make one audio track with `impulse.wav`, and insert Delay > Stereo Delay.
  - Record sections 1–6: open every menu, turn every control to both ends, and note the defaults straight after inserting.
- [ ] **Step 4: Bounce the impulse once per setting.** Use File > Bounce > Project or Section into the scratchpad. Unless noted, Tempo Sync is off, Routing is Straight and Stereo Link is on.
  - a) Defaults.
  - b) Delay 500 ms, Feedback 0, Output Mix at 100, 75, 50, 25 and 0 (five bounces).
  - c) Delay 500 ms, Output Mix 100, Feedback at 25, 50 and 100.
  - d) Stereo Link off: Left 300 ms, Right at minimum, Feedback 0, Crossfeed Left to Right at 50.
  - e) `burst.wav` at Delay 500 ms with Feedback 50: once with Low Cut 1 kHz, once with High Cut 1 kHz.
  - f) Tempo Sync on with 1/8 dotted on both sides.
- [ ] **Step 5: Analyse the bounces.** A scratch Node script parses each WAV and prints the time (ms) and level (dBFS) of each peak, per channel. For (e), it also prints the band energy above and below 1 kHz for the first and second repeat. Write the numbers into section 7.
- [ ] **Step 6: Check the result.**
  - Every section 1–8 is filled in.
  - In (f), the first echo is 360 ± 1 ms after the dry peak.
  - In (b) and (c), the levels change monotonically with the control.
- [ ] **Step 7: Commit.**

```bash
git add docs/logic-plugins/stereo-delay.md
git commit -m "docs: record Logic Pro 13 Stereo Delay reference"
```

### Task 2: Note maths and marking core

**Files:**
- Create: `public/toolkit/core/music.js`, `public/toolkit/core/marking.js`
- Test: `tests/toolkit/music.test.mjs`, `tests/toolkit/marking.test.mjs`
- Modify: `package.json`. Add the script `"test:toolkit": "node --test \"tests/toolkit/*.test.mjs\""`.

**Interfaces:**
- Produces (`music.js`):
  - `NOTES: Array<{ id: string, beats: number, uk: string }>`, in this order:

    | id | beats | uk |
    |---|---|---|
    | `'1/1'` | 4 | `'semibreve'` |
    | `'1/2.'` | 3 | `'dotted minim'` |
    | `'1/2'` | 2 | `'minim'` |
    | `'1/2T'` | 4/3 | `'minim triplet'` |
    | `'1/4.'` | 1.5 | `'dotted crotchet'` |
    | `'1/4'` | 1 | `'crotchet'` |
    | `'1/4T'` | 2/3 | `'crotchet triplet'` |
    | `'1/8.'` | 0.75 | `'dotted quaver'` |
    | `'1/8'` | 0.5 | `'quaver'` |
    | `'1/8T'` | 1/3 | `'quaver triplet'` |
    | `'1/16.'` | 0.375 | `'dotted semiquaver'` |
    | `'1/16'` | 0.25 | `'semiquaver'` |
    | `'1/16T'` | 1/6 | `'semiquaver triplet'` |
    | `'1/32'` | 0.125 | `'demisemiquaver'` |

  - `beatMs(bpm: number): number`, which is `60000 / bpm`.
  - `beatsToMs(beats: number, bpm: number): number`.
  - `noteMs(id: string, bpm: number): number`, which throws `Error('Unknown note: ' + id)` for an unknown id.
  - `noteByBeats(beats: number): { id, beats, uk } | null`, matching within 1e-6.
  - `octaves(a: number, b: number): number`, which is `Math.abs(Math.log2(a / b))`.
- Produces (`marking.js`):
  - `expandKey(plugin, key: string): string[]` returns `plugin.pairs[key] ?? [key]`.
  - `compareValue(param: { unit?: string }, yours, target, tolerance?: number): { ok: boolean, direction: 'high' | 'low' | null }`.
    - With no tolerance, numbers pass within 1e-6; anything else must be `===`.
    - With a tolerance, `'Hz'` uses `octaves(yours, target) <= tolerance`, and every other unit uses `Math.abs(yours - target) <= tolerance`.
    - `direction` is `null` when the value passes, and also for non-numbers. Otherwise it is `'high'` if `yours > target`, else `'low'`.
  - `markAttempt(plugin, level: { exact: string[], tolerance: Record<string, number>, target: Settings }, settings: Settings): { pass: boolean, rows: Row[] }`.
    - `Row` is `{ id, label, kind: 'exact' | 'tolerance', ok, direction, yours: string, target: string }`.
    - Rows come in this order: the expanded `exact` keys, then the expanded `tolerance` keys.
    - `label` comes from `plugin.paramLabel(id)`, and the values from `plugin.format(id, value)`.
    - Keys that aren't marked never affect `pass`.
  - `hintLines(plugin, rows): string[]`. For each failed row it returns `` `${label}: ${plugin.describe(id, direction)}` ``, or `` `${label}: not the same setting` `` when `direction` is `null`.

- [ ] **Step 1: Write the failing tests.** The marking tests use a fake plugin defined in the test:
  - params `L.feedback`, `R.feedback` (unit `'%'`), `L.delaySync`, `R.delaySync` (unit `'beats'`), `L.lowCut` (`'Hz'`) and `routing` (a menu);
  - `pairs: { feedback: ['L.feedback', 'R.feedback'], delaySync: ['L.delaySync', 'R.delaySync'] }`;
  - `paramLabel: id => id`, `format: (id, v) => String(v)`, `describe: (id, d) => d === 'high' ? 'too high' : 'too low'`.

  Assertions:
  - `noteMs('1/8.', 125) === 360`
  - `noteMs('1/4', 120) === 500`
  - `Math.abs(noteMs('1/8T', 120) - 166.6667) < 1e-3`
  - `beatsToMs(1.125, 125) === 540`
  - `noteByBeats(0.75).uk === 'dotted quaver'`
  - `noteByBeats(1.125) === null`
  - `noteMs('1/7', 120)` throws
  - `compareValue({unit:'%'}, 30, 38, 10).ok === true`
  - `compareValue({unit:'%'}, 30, 41, 10)` deep-equals `{ok:false, direction:'low'}`
  - `compareValue({unit:'ms'}, 360, 364, 5).ok === true`
  - `compareValue({unit:'ms'}, 360, 366, 5).ok === false`
  - `compareValue({unit:'Hz'}, 1000, 1250, 1/3).ok === true`
  - `compareValue({unit:'Hz'}, 1000, 1300, 1/3).ok === false`
  - `compareValue({}, 0.75, 0.75 + 1e-9).ok === true`
  - `compareValue({}, 0.75, 1).direction === 'low'`
  - `compareValue({}, 'Straight', 'Ping Pong L/R')` deep-equals `{ok:false, direction:null}`
  - `markAttempt` on the level `{ exact:['delaySync'], tolerance:{feedback:10}, target:{'L.delaySync':0.75,'R.delaySync':0.75,'L.feedback':30,'R.feedback':30} }`:
    - with matching settings (and a different `routing`), `pass === true` and the row ids are `['L.delaySync','R.delaySync','L.feedback','R.feedback']`;
    - with `R.delaySync: 1`, `pass === false` and the `R.delaySync` row has `{ok:false, direction:'high'}`;
    - `hintLines` on that failing result deep-equals `['R.delaySync: too high']`.
- [ ] **Step 2: Watch them fail.** Run `npm run test:toolkit`. Expected: FAIL, because the modules can't be found.
- [ ] **Step 3: Implement** `music.js` and `marking.js` with the signatures above.
- [ ] **Step 4: Watch them pass.** Run `npm run test:toolkit`. Expected: all pass.
- [ ] **Step 5: Commit.**

```bash
git add public/toolkit/core/music.js public/toolkit/core/marking.js tests/toolkit/music.test.mjs tests/toolkit/marking.test.mjs package.json
git commit -m "feat(toolkit): note maths and attempt marking"
```

### Task 3: Stereo Delay definition

**Files:**
- Create: `public/toolkit/plugins/stereo-delay.js` (definition and pure helpers only; `createEngine` arrives in Task 4), `public/toolkit/plugins/index.js`
- Test: `tests/toolkit/stereo-delay.test.mjs`

**Interfaces:**
- Consumes: `docs/logic-plugins/stereo-delay.md` (Task 1); `beatsToMs` and `noteByBeats` from `core/music.js`.
- Produces: the default export `stereoDelay`:
  - `id: 'stereo-delay'`, `name: 'Stereo Delay'`, `menuPath: 'Delay > Stereo Delay'`, `logicVersion: '13.0'`.
  - `params: Param[]`, where `Param` is `{ id, label, channel: 'left' | 'right' | null, control: 'knob' | 'slider' | 'menu' | 'button' | 'field', unit: string, min?, max?, step?, options?: string[], default, verified: boolean }`.
    - Starting ids: global `routing`, `tempoSync`, `stereoLink`. Per channel X in {`L`, `R`}: `X.input`, `X.delaySync` (in beats, used when Tempo Sync is on), `X.delayMs` (in ms, used when it's off), `X.note` (the grid), `X.deviation`, `X.lowCut`, `X.highCut`, `X.feedback`, `X.feedbackPhase`, `X.crossfeed` (the Left side is "Crossfeed Left to Right"), `X.crossfeedPhase`, `X.outputMix`.
    - Labels, ranges, defaults and the set of ids follow Task 1 exactly. Rename, add or drop an id only to match Logic.
    - `verified` is `true` only for values read off Logic in Task 1.
  - `pairs`: every per-channel concept maps to `[L.x, R.x]`, for example `pairs.feedback = ['L.feedback', 'R.feedback']`.
  - `layout: Array<{ title, ids }>`: the left channel, the right channel, and "Global and Output Mix", with titles and order as in Logic.
  - `routingPresets: Record<string, Partial<Settings>>`, from Task 1 section 5. It has no entry for `'Customized'`.
  - `defaults(): Settings`.
  - `paramLabel(id): string`, for example `'Right Delay Time'`, `'Left Feedback'`, `'Tempo Sync'`.
  - `format(id, value): string`:
    - beats use Logic's display text from Task 1;
    - ms gives `'360 ms'` and % gives `'30 %'`;
    - Hz below 1000 gives `'800 Hz'`, and 1000 or above gives `'2.5 kHz'`;
    - buttons give `'On'` or `'Off'`, and menus return the value itself.
  - `describe(id, direction): string`:
    - delay: `'too long'` / `'too short'`;
    - feedback: `'too many repeats'` / `'too few repeats'`;
    - outputMix: `'too loud'` / `'too quiet'`;
    - crossfeed: `'too much'` / `'too little'`;
    - everything else: `'too high'` / `'too low'`.
  - `delaySeconds(settings, side: 'L' | 'R', bpm): number`. When synced, it's `beatsToMs(delaySync, bpm)` adjusted by Deviation (as Task 1 records), divided by 1000. Otherwise it's `delayMs / 1000`.
  - `outputMixFor(wetToDry: number): number`: the Output Mix value that puts the wet signal at `wetToDry` × the dry level (from the Task 1 law), rounded to the param's step.
  - `normalise(settings): Settings`. When Tempo Sync is on, it sets each `X.note` to the coarsest grid option that `X.delaySync` is a whole multiple of.
  - `clampLoop(fbL, fbR, cfLR, cfRL): [fbL, fbR, cfLR, cfRL]`. The inputs are signed gains between −1 and 1. All four are scaled by one factor so that `max(|fbL| + |cfRL|, |fbR| + |cfLR|) <= 0.98`. If that's already true, they come back unchanged.
- Produces (`plugins/index.js`): `export default { 'stereo-delay': stereoDelay }`.

- [ ] **Step 1: Write the failing tests.**
  - Every param has `id`, `label`, `control`, `default` and a boolean `verified`.
  - Ids are unique.
  - Every menu `default` is one of its `options`.
  - Numeric defaults lie within `[min, max]`.
  - Every left-channel param's concept appears in `pairs`.
  - `L.input` options deep-equal `['Off', 'Left', 'Right', 'L + R', 'L − R']` (with U+2212 in the last one, unless Task 1 shows otherwise).
  - `routing` options deep-equal `['Customized', 'Straight', 'Crossfeed', '90/10', '10/90', 'Ping Pong L/R', 'Pan L/R', 'Rotate L/R']`, in Task 1's order.
  - `delaySeconds({tempoSync:true,'R.delaySync':0.75,'R.deviation':0}, 'R', 125) === 0.36`.
  - `delaySeconds({tempoSync:false,'R.delayMs':523}, 'R', 125) === 0.523`.
  - `clampLoop(1, 1, 1, 1)` has both row sums `<= 0.98 + 1e-9`.
  - `clampLoop(0.3, 0.3, 0, 0)` deep-equals `[0.3, 0.3, 0, 0]`.
  - `format('L.delayMs', 360) === '360 ms'`.
  - `format('R.delaySync', 0.75)` equals Task 1's display text for a dotted 1/8.
  - `describe('L.feedback', 'high') === 'too many repeats'`.
  - `normalise({...defaults, tempoSync:true, 'L.delaySync':1.125})['L.note']` is the 1/32 grid option.
  - Each param's `min`, `max` and `default` equal a constants table copied into the test from `docs/logic-plugins/stereo-delay.md` section 1.
- [ ] **Step 2: Watch them fail.** Run `npm run test:toolkit`. Expected: the new file fails because the module can't be found.
- [ ] **Step 3: Implement** the definition as described.
- [ ] **Step 4: Watch them pass.** Run `npm run test:toolkit`. Expected: all pass.
- [ ] **Step 5: Commit.**

```bash
git add public/toolkit/plugins/stereo-delay.js public/toolkit/plugins/index.js tests/toolkit/stereo-delay.test.mjs
git commit -m "feat(toolkit): Stereo Delay definition from Logic 13"
```

### Task 4: Stereo Delay sound engine

**Files:**
- Modify: `public/toolkit/plugins/stereo-delay.js` (add `createEngine`)
- Create: `tests/toolkit/browser/engine-check.js`; `.claude/launch.json` (never committed): `{"version":"0.0.1","configurations":[{"name":"vite","runtimeExecutable":"npm","runtimeArgs":["run","dev","--","--port","5173","--strictPort"],"port":5173}]}`

**Interfaces:**
- Consumes: `delaySeconds`, `clampLoop` and the Task 1 laws.
- Produces: `stereoDelay.createEngine(ctx: BaseAudioContext, opts?: { maxDelaySeconds?: number }): { input: AudioNode, output: AudioNode, set(settings: Settings, bpm: number): void, dispose(): void }`.
  - `maxDelaySeconds` defaults to the larger of 6.1 and (Logic's maximum Delay Time + 0.1 s).
  - The input takes mono or stereo; mono reaches both sides equally. The output is stereo.
  - Each side: Input select → sum of the input, its own feedback and the other side's crossfeed → `DelayNode` → cut filters (placement and slope from Task 1) → wet tap → Output Mix gain → merger.
  - Feedback and crossfeed gains come from `clampLoop`. Each Phase button flips its gain's sign.
  - The dry path is at unity, unless Task 1 says otherwise.
  - The final stage is a soft limiter: unchanged for |x| ≤ 0.8, then curving smoothly towards ±1.0. It never clips hard.
  - `set` uses `setTargetAtTime(value, now, 0.02)` for every gain, filter frequency and delay time.

- [ ] **Step 1: Write the browser check.** `tests/toolkit/browser/engine-check.js` is a script for the page context. It does `const { default: sd } = await import('/toolkit/plugins/stereo-delay.js')`, renders in an `OfflineAudioContext(2, 44100 * seconds, 44100)` with a one-sample impulse of 0.5 at 0.1 s, and returns a JSON report. It renders:
  - (a) Tempo Sync on, both sides 0.75 beats, BPM 125, Feedback 0, Output Mix `outputMixFor(1)`. Expect dry peaks at 100 ms and echoes at 460 ms, ±1 ms, on both channels. The echo level must be within 0.5 dB of Task 1's (f) bounce.
  - (b) As (a) but Feedback 50. The second echo divided by the first matches Task 1's Feedback law within 0.5 dB.
  - (c) Stereo Link off, Left 1.125 beats, Right 0.75. Left echo at 640 ms and right echo at 460 ms, ±1 ms.
  - (d) Feedback 100 and Crossfeed 100 on both sides with both Phase buttons on, rendered for 10 s. Max |sample| ≤ 1.0, no NaN, and the peak in the last second ≤ the peak in the first second after the dry.
  - (e) Mono input with symmetric settings: the left and right channels match sample for sample.
- [ ] **Step 2: Watch it fail.** Start the dev server with `preview_start` `vite`, open `http://localhost:5173/student-toolkit.html#fx`, and run the script with `javascript_tool`. Expected: an error, because `createEngine` is not a function.
- [ ] **Step 3: Implement** `createEngine` as described.
- [ ] **Step 4: Watch it pass.** Run the script again. Expected: the report has `pass: true` for (a)–(e).
- [ ] **Step 5: Run the Node tests.** Run `npm run test:toolkit`. Expected: still all pass, because importing the module in Node touches no browser globals.
- [ ] **Step 6: Commit.**

```bash
git add public/toolkit/plugins/stereo-delay.js tests/toolkit/browser/engine-check.js
git commit -m "feat(toolkit): Stereo Delay engine with loop and output safety"
```

### Task 5: Synth sources and click

**Files:**
- Create: `public/toolkit/core/sources.js`
- Test: `tests/toolkit/sources.test.mjs`

**Interfaces:**
- Produces:
  - `SOURCE_IDS = ['clean-guitar', 'perc']`.
  - `PATTERNS = { 'clean-guitar': ['sparse', 'eighths'], perc: ['sparse'] }`.
  - `mulberry32(seed: number): () => number`.
  - `renderSource(id, { bpm, pattern = 'sparse', bars = 2, sampleRate = 44100, seed = 1 }): { data: Float32Array, onsets: number[], length: number }`.
    - The output is mono, with its peak normalised to 0.7.
    - `length = Math.round(bars * 4 * 60 / bpm * sampleRate)`.
    - `'sparse'` puts onsets on beats 1 and 3 of each bar; `'eighths'` puts one on every eighth note.
    - Onset sample indices are `Math.round(beatPosition * 60 / bpm * sampleRate)`.
    - `'clean-guitar'` is Karplus-Strong plucks cycling D5, A4, F#4, A4 (587.33, 440, 369.99 and 440 Hz). `'perc'` is a 40 ms band-passed noise hit.
    - It throws on an unknown id or pattern.
  - `renderClick({ bpm, bars = 2, sampleRate = 44100 }): Float32Array`. It has the same length as `renderSource`, with a 50 ms blip on each beat: 1600 Hz at gain 0.5 on beat 1, and 1000 Hz at 0.35 on the others, decaying exponentially. This matches the Delay trainer's click.

- [ ] **Step 1: Write the failing tests.**
  - `renderSource('clean-guitar', {bpm:125})`: `length === 169344`, `onsets` deep-equal `[0, 42336, 84672, 127008]`, and the peak is within 1e-6 of 0.7.
  - Two calls with `seed: 1` are identical element by element; `seed: 2` differs.
  - `pattern: 'eighths'` gives 16 onsets, 10584 apart.
  - `renderClick({bpm:125})` has `length === 169344`, energy in the first 50 ms, and |x| < 1e-6 for every sample between 60 ms and 470 ms.
  - `renderSource('banjo', {bpm:120})` throws.
- [ ] **Step 2: Watch them fail.** Run `npm run test:toolkit`. Expected: FAIL, because the module can't be found.
- [ ] **Step 3: Implement** `sources.js`.
- [ ] **Step 4: Watch them pass.** Run `npm run test:toolkit`. Expected: all pass.
- [ ] **Step 5: Commit.**

```bash
git add public/toolkit/core/sources.js tests/toolkit/sources.test.mjs
git commit -m "feat(toolkit): deterministic synth sources and click"
```

### Task 6: Quick-Fire 5

**Files:**
- Create: `public/toolkit/core/quickfire.js`, `public/toolkit/quickfire.js`
- Test: `tests/toolkit/quickfire.test.mjs`

**Interfaces:**
- Consumes: `noteMs` (in the tests only).
- Produces:
  - A bank entry (used in task files) is either:
    - fixed: `{ id, level: 1 | 2 | 3 | 4 | 5 | 'any', prompt, options: [string, string, string, string], explain }`, where `options[0]` is the correct answer; or
    - generated: `{ id, level, make({ bpm, rng }) => { prompt, options, explain } }`, where again `options[0]` is the correct answer.
  - `resolveQuestion(entry, { bpm, rng }): { id, prompt, options: string[4], answer: number, explain }`. It shuffles the options with `rng`, and `answer` is the new index of the original `options[0]`.
  - `drawQuickFire(bank, { level, seen = [], bpm, rng = Math.random, count = 5 }): Question[]`. It draws from these groups in order: unseen entries tagged `level`, unseen `'any'`, seen `level`, then seen `'any'`. Each group is shuffled. It takes the first `count` with no duplicates and resolves each one.
  - `mountQuickFire(el, { questions, store, onDone(score, results) }): { cancel() }`.
    - Each question gets 10 s, or 15 s when `store.get('qfMoreTime', false)` is true. A "More time" `.tg` toggle stores that setting.
    - It shows "Quick-Fire 5 · Question n of 5", a countdown `.meter`, the prompt and four buttons in a two-column `.answers` grid.
    - A tap marks the answer `.right` or `.wrong` and shows the correct one, then pauses 700 ms after a right answer or 1600 ms after a wrong one.
    - A timeout counts as wrong and shows the correct answer.
    - At the end it shows "Score n / 5" in `.big`, then each miss with its prompt, correct answer and explanation, then calls `onDone`.
    - `cancel()` clears every timer and empties `el`.

- [ ] **Step 1: Write the failing tests** for the core module.
  - `resolveQuestion` keeps the same four strings, `options[answer]` equals the original `options[0]`, and the result is deterministic with `mulberry32(7)`.
  - Use a bank of 6 level-2 entries, 3 `'any'` and 5 level-1:
    - `drawQuickFire(bank, {level:2, bpm:125, rng})` returns 5 distinct ids, all tagged level 2;
    - with 4 of the level-2 ids in `seen`, the result holds the 2 unseen level-2 ids and 3 `'any'` ids;
    - with `count: 20`, it returns 14 distinct questions.
  - A `make` entry gets `bpm === 125`. One that returns `options[0] = String(noteMs('1/4', 125))` gives the correct option `'480'`.
- [ ] **Step 2: Watch them fail.** Run `npm run test:toolkit`. Expected: FAIL, because the module can't be found.
- [ ] **Step 3: Implement** `core/quickfire.js`, then the UI in `quickfire.js` with the interface above.
- [ ] **Step 4: Watch them pass.** Run `npm run test:toolkit`. Expected: all pass.
- [ ] **Step 5: Check the UI in the browser.** On the dev server's `/student-toolkit.html`, use `javascript_tool` to import `/toolkit/quickfire.js`, mount it on a fresh `div` with five fixed questions, and check:
  - letting one time out marks it wrong;
  - answering the rest gives the right score;
  - calling `cancel()` mid-question means no DOM changes over the next 12 s (a `MutationObserver` count of 0).
- [ ] **Step 6: Commit.**

```bash
git add public/toolkit/core/quickfire.js public/toolkit/quickfire.js tests/toolkit/quickfire.test.mjs
git commit -m "feat(toolkit): Quick-Fire 5 draw and UI"
```

### Task 7: Levels, validation, progress, visibility and the checker

**Files:**
- Create: `public/toolkit/core/levels.js`, `core/validate.js`, `core/progress.js`, `core/visibility.js`; `scripts/check-fx-tasks.mjs`; `tests/toolkit/fixtures/tasks-index.js` (one valid and one invalid task)
- Test: `tests/toolkit/levels.test.mjs`, `validate.test.mjs`, `progress.test.mjs`, `visibility.test.mjs`, `check-script.test.mjs`
- Modify: `package.json`. Add the script `"check:fx-tasks": "node scripts/check-fx-tasks.mjs"`.

**Interfaces:**
- Consumes: `plugins/index.js`; `drawQuickFire` and `resolveQuestion`; `SOURCE_IDS` and `PATTERNS`.
- Produces:
  - `resolveLevel(task, index: 0–4, plugin, rng = Math.random): ResolvedLevel`.
    - It starts from `plugin.defaults()`, then applies `level.target`, then each `level.random` key:
      - an array picks one item;
      - `{ min, max, step }` picks a stepped value;
      - `bpm: [min, max]` picks an integer;
      - `source: ['clean-guitar:sparse', ...]` picks one source and pattern.
    - A pair key gives both sides the same value when `stereoLink` is on, and independent values when it's off.
    - Last it applies `plugin.normalise`.
    - `source` is `level.source` if set, else a pick from `level.random.source`, else `{ id: task.source.id, pattern: task.source.pattern }`.
    - `bpm` is a pick from `level.random.bpm` if set, else `task.source.bpm`.
  - `validateTask(task, plugins): { errors: string[], warnings: string[], unverified: string[] }`. Every message starts with the field path.
    - `id` matches `/^[a-z0-9]+(-[a-z0-9]+)*$/`; `status` is `'draft'` or `'live'`; `plugin` exists; `title` and `effect` are non-empty.
    - `reference.artist`, `song` and `listenFor` are non-empty. `youtubeId` is `''` or matches `/^[A-Za-z0-9_-]{11}$/`. `start` is `null` or an integer ≥ 0.
    - `specTag.components` is a non-empty subset of `['C1', 'C2', 'C3', 'C4']`, and `area` and `topic` are non-empty.
    - `source.kind` is `'synth'` (with an id in `SOURCE_IDS` and a pattern in `PATTERNS[id]`) or `'file'` (with a `url`). `source.bpm` is 40–240.
    - There are exactly 5 levels. Each has a non-empty `name` and `brief`, and no `\d+ ?(ms|BPM)` in `brief`.
    - Every `target` key is a param id with a valid value. `exact` has 1–2 keys and `tolerance` has 1–2 keys, all present in the target once expanded, and each tolerance > 0. `locked` holds only param ids. `random` keys are valid.
    - Tolerance warnings: `'%'` above 15, `'ms'` above 10, `'Hz'` above 0.5.
    - `reveal.original` and `reveal.logic` are a string, or a `({ bpm }) => string` that returns non-empty for bpm 125. `reveal.sources` holds at least one `https://` URL.
    - Quick-Fire: each level 1–5 has at least 5 entries tagged to it. Fixed entries have 4 distinct options and a non-empty `prompt` and `explain`. Each `make` entry is called with bpm 60, 90, 125 and 140, and must return that same shape.
    - A `'live'` status also needs a non-empty `youtubeId`, an integer `start`, and non-empty `checked.by` and `checked.date`, and the plugin must have no unverified params. Otherwise it's an error naming them.
    - `unverified` lists the ids of plugin params with `verified !== true`.
  - `createProgress(store): { unlockedLevel(id): 1–5, recordAttempt(id, level), markPassed(id, level), recordQuickFire(id, level, score), seenQuestions(id): string[], addSeen(id, ids) }`.
    - The state is `{ passed: bool[5], attempts: int[5], qf: (number | null)[5], seen: string[] }`, stored under `'rec_' + id`.
    - Any store error is caught, and the state carries on in memory.
  - `canShowDrafts({ hostname, search }): boolean` and `visibleTasks(tasks, loc): Task[]`.
  - `scripts/check-fx-tasks.mjs [tasksIndexPath]`. The default path is `public/toolkit/tasks/index.js`.
    - It prints one line per task: `✓ <id>: 0 errors, <w> warnings, <u> unverified`, or `✗ <id>: <n> errors`, followed by each message indented two spaces.
    - It exits 1 if any task has errors.

- [ ] **Step 1: Write the failing tests.**
  - **levels:** with `mulberry32(3)`, `random: {delaySync:[0.5, 0.75, 1]}` gives the same value on both sides when `stereoLink` is true. `bpm: [90, 140]` gives an integer in range. `exact`, `tolerance` and `locked` are carried through. The same seed gives the same result.
  - **validate:** use the fixture's valid task with the real stereo-delay plugin.
    - It gives `errors` deep-equal `[]`.
    - Breaking one field at a time gives an error containing `levels[2].exact`, `quickfire: level 3 has 4 entries (needs 5)`, `reference.youtubeId` and `status live needs checked.by`.
    - A `'%'` tolerance of 20 gives a warning.
    - A live task while the plugin still has unverified params gives an error listing them.
  - **progress:** fresh progress gives `unlockedLevel('x') === 1`. After `markPassed('x', 1)` it's 2, and it's saved under `'rec_x'` in a fake store. The test `progress survives a throwing store` uses a store whose `get` and `set` throw: it still reaches 2 after `markPassed`, with no exception.
  - **visibility:** these are true: `localhost`, `127.0.0.1`, `[::1]`, `mtg.localhost`, and `musictechguru.com` with `?drafts=1` or `?embed=1&drafts=1`. These are false: `musictechguru.com` with `''`, and with `?drafts=0`.
  - **check script:** spawn `node scripts/check-fx-tasks.mjs tests/toolkit/fixtures/tasks-index.js`. Expect exit code 1, a `✓` line for the valid id and a `✗` line for the invalid id.
- [ ] **Step 2: Watch them fail.** Run `npm run test:toolkit`. Expected: FAIL, because the modules can't be found.
- [ ] **Step 3: Implement** the four core modules and the script.
- [ ] **Step 4: Watch them pass.** Run `npm run test:toolkit`. Expected: all pass.
- [ ] **Step 5: Commit.**

```bash
git add public/toolkit/core/levels.js public/toolkit/core/validate.js public/toolkit/core/progress.js public/toolkit/core/visibility.js scripts/check-fx-tasks.mjs tests/toolkit package.json
git commit -m "feat(toolkit): level resolving, task validation, progress and draft visibility"
```

### Task 8: The U2 model task

**Files:**
- Create: `public/toolkit/tasks/delay-u2-streets.js`, `public/toolkit/tasks/index.js` (`export default [u2Streets]`)
- Test: `tests/toolkit/u2-task.test.mjs`

**Interfaces:**
- Consumes: `stereoDelay` (`outputMixFor`, `delaySeconds`), `resolveLevel`, `validateTask`, `noteMs`, `beatsToMs`, and the bank entry format.
- Produces: the task object.

**Fixed content:**
- `id: 'delay-u2-streets'`, `status: 'draft'`, `checked: { by: '', date: '' }`, `effect: 'Delay'`, `plugin: 'stereo-delay'`, `title: 'Match the Delay'`.
- `reference: { artist: 'U2', song: 'Where the Streets Have No Name', year: 1987, youtubeId: 'GzZWSrr5wFI', start: null, listenFor: 'Listen for each guitar note coming back a dotted quaver later, filling the gaps into a run of sixteenths.' }`.
- `specTag: { components: ['C3', 'C4'], area: 'Recording and production techniques for both corrective and creative purposes', topic: 'Tempo-synced delay (dotted 1/8)' }`.
- `source: { kind: 'synth', id: 'clean-guitar', pattern: 'sparse', bpm: 125 }`.

**Levels.** Levels 1–3 and 5 lock `tempoSync` (on) and `routing` (`'Straight'`), and so does level 4. Levels 1, 2 and 5 also lock `stereoLink` (on).

| Level | name | target | random | exact | tolerance |
|---|---|---|---|---|---|
| 1 | `'One loud dotted-quaver delay'` | `delaySync` 0.75 on both sides, `feedback` 30, `outputMix` = `outputMixFor(1)` | – | `['delaySync']` | `{ feedback: 10, outputMix: 10 }` |
| 2 | `'Quieter: 1/8, dotted 1/8 or 1/4?'` | `outputMix` = `outputMixFor(0.5)` | `delaySync: [0.5, 0.75, 1]`, `feedback: { min: 20, max: 40, step: 5 }` | `['delaySync']` | `{ feedback: 10, outputMix: 10 }` |
| 3 | `'Left and right set differently'` | `stereoLink: false`, `L.delaySync` 1, `R.delaySync` 0.75, `feedback` 25, `outputMix` = `outputMixFor(1)` | – | `['delaySync']` | `{ feedback: 10 }` |
| 4 | `'The Edge’s two-delay setup'` | `source: { id: 'clean-guitar', pattern: 'eighths' }`, `stereoLink: false`, `R.delaySync` 0.75, `L.delaySync` 1.125, `R.outputMix` = `outputMixFor(0.7)`, `L.outputMix` = `outputMixFor(0.5)`, `R.feedback` 15, `L.feedback` 0 | – | `['delaySync']` | `{ outputMix: 10, feedback: 10 }` |
| 5 | `'Random tempo or sound'` | `stereoLink: true` | `bpm: [90, 140]`, `source: ['clean-guitar:sparse', 'clean-guitar:eighths', 'perc:sparse']`, `delaySync: [0.5, 0.75, 1, 1/3, 2/3]`, `feedback: { min: 10, max: 50, step: 5 }`, `outputMix: [outputMixFor(0.5), outputMixFor(0.7), outputMixFor(1)]` | `['delaySync']` | `{ feedback: 10, outputMix: 10 }` |

**Reveal:**
- `original` is a `({ bpm })` function. It covers:
  - Thor's figures: a Korg SDD-3000 (the homework also names the EHX Deluxe Memory Man), with a dotted 1/8 against straight eighths making a sixteenth-note gallop, mixed equally with the dry signal;
  - the fan analysis's two delays and their modulation, which Stereo Delay can't add.
- `logic` is a `({ bpm })` function: how to set this up in Stereo Delay, with ms computed from `bpm`.
- `sources: ['https://www.amnesta.net/edge_delay/streets.html']`.

**Quick-Fire:** 25 entries, 5 per level, covering parameters, calculations, comparisons, the plugin's name and how the record was made. Each has a one-line `explain`. These entries are fixed, with `options[0]` correct:
- level 1, `make`: `` `At ${bpm} BPM, how long is a dotted 1/8 delay?` ``. Options are `noteMs` of `'1/8.'`, `'1/8'`, `'1/4'` and `'1/16'`, formatted as `'360 ms'` and so on.
- level 1: "Which control sets how many repeats you hear?" `['Feedback', 'Output Mix', 'Low Cut', 'Deviation']`.
- level 1: "Which Logic plugin did you just use?" `['Stereo Delay', 'Tape Delay', 'Delay Designer', 'Sample Delay']`.
- level 2: "Which is longer: a 1/4 or a dotted 1/8?" `['1/4', 'Dotted 1/8', 'They are the same', 'It depends on the tempo']`.
- level 3: "What does Stereo Link do?" `['Moves both sides together', 'Swaps left and right', 'Mutes the right side', 'Syncs to the tempo']`.
- level 4: "Which delay unit is The Edge best known for on The Joshua Tree?" `['Korg SDD-3000', 'Roland RE-201 Space Echo', 'Binson Echorec', 'Boss DD-3']`.
- level 4, `make`: `` `How long is 9/32 at ${bpm} BPM?` `` with `beatsToMs(1.125, bpm)` first.

- [ ] **Step 1: Write the failing tests.**
  - `validateTask(u2, plugins).errors` deep-equals `[]`.
  - `resolveLevel(u2, 0, stereoDelay, mulberry32(1))`: `delaySeconds(target, 'R', 125) === 0.36`.
  - `resolveLevel(u2, 3, …)`: `delaySeconds(target, 'L', 125) === 0.54` and `delaySeconds(target, 'R', 125) === 0.36`.
  - The level-1 dotted-1/8 entry resolved at 125 has `'360 ms'` as its correct option.
  - `status === 'draft'`, `reference.start === null` and `reference.youtubeId === 'GzZWSrr5wFI'`.
  - Spawning `npm run check:fx-tasks` exits 0 and prints `✓ delay-u2-streets: 0 errors`.
- [ ] **Step 2: Watch them fail.** Run `npm run test:toolkit`. Expected: FAIL, because the module can't be found.
- [ ] **Step 3: Write the task file and the index.**
- [ ] **Step 4: Watch them pass.** Run `npm run test:toolkit && npm run check:fx-tasks`. Expected: all pass, and the checker prints the `✓` line, with unverified count 0 if Task 1 completed.
- [ ] **Step 5: Commit.**

```bash
git add public/toolkit/tasks tests/toolkit/u2-task.test.mjs
git commit -m "feat(toolkit): U2 Match the Delay model task (draft)"
```

### Task 9: Plugin panel

**Files:**
- Create: `public/toolkit/panel.js`, `public/toolkit/recreate.css` (the panel styles; Task 11 adds the runner styles)

**Interfaces:**
- Consumes: the plugin definition (`params`, `layout`, `pairs`, `format`, `routingPresets`, `normalise`), and Task 1 sections 2, 4, 5 and 6.
- Produces: `renderPanel(el, plugin, { settings, locked = [], bpm, onChange(settings) }): { get(): Settings, set(settings): void, setLocked(ids: string[]): void, setBpm(bpm): void, destroy(): void }`.
  - **Layout:** a `.rec-panel` with one titled section per `layout` entry. It's 3 columns at 900 px or wider, and 1 column below 700 px.
  - **Knob:** `<div class="rec-knob" role="slider" tabindex="0">` with `aria-label`, `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and `aria-valuetext` (from `format`), an SVG arc and a readout.
    - Pointer drag: 150 px of vertical movement covers the full range, and the knob has `touch-action: none`.
    - Keys: ↑/→ adds one step and ↓/← takes one away; PageUp/PageDown move 10 steps; Home and End jump to the ends.
    - A double-click resets it to the default.
  - **Other controls:** a slider is `input[type=range]`, a menu is `select`, a button is a `.tg` toggle, and a field is `input[type=number]`.
  - **Delay Time:** it edits `X.delaySync`, stepped by the `X.note` grid, when Tempo Sync is on, and `X.delayMs` when it's off. It also has the note and dot quick buttons, and ÷2 and ×2, behaving as Task 1 recorded.
  - **Stereo Link:** while it's on, an edit to one side is applied to the other side as Task 1 section 6 recorded.
  - **Routing:** choosing an option applies `routingPresets[option]`, and a later manual edit sets it to `'Customized'` (per Task 1).
  - **Locked ids** are disabled, with `title="Set for this level"`.
  - Every change calls `onChange(get())`.

- [ ] **Step 1: Implement** `panel.js` and the panel CSS.
- [ ] **Step 2: Check the panel.** On the dev server's `/student-toolkit.html`, use `javascript_tool` to add `<link rel="stylesheet" href="toolkit/recreate.css">`, import the panel and the plugin, and mount on a fresh `div` with `bpm` 125. Check:
  - (a) focusing Right Delay Time and pressing ArrowUp changes `aria-valuenow` and calls `onChange` once;
  - (b) with Stereo Link on, changing Left Feedback also changes Right Feedback;
  - (c) choosing Routing → Ping Pong L/R applies the preset's values;
  - (d) a locked id's control is disabled.
- [ ] **Step 3: Check the knob by drag.** Drag a knob in the pane with the `computer` tool, and check that its value changes and the page doesn't scroll.
- [ ] **Step 4: Check phone width.** `resize_window` to `mobile`. Check that `document.documentElement.scrollWidth <= innerWidth`, the sections are stacked, and every control is tappable at a size of 44 px or more. Then reset to `desktop`.
- [ ] **Step 5: Commit.**

```bash
git add public/toolkit/panel.js public/toolkit/recreate.css
git commit -m "feat(toolkit): Logic-style plugin panel"
```

### Task 10: YouTube clip

**Files:**
- Create: `public/toolkit/youtube.js`
- Test: `tests/toolkit/youtube-format.test.mjs`

**Interfaces:**
- Produces:
  - `formatTime(sec: number): string`, giving `'m:ss'`. It's pure and exported.
  - `mountYouTube(el, { id, start, artist, song, onPlay, timeoutMs = 8000 }): { pause(), destroy() }`.
    - **No `id`:** it shows "Clip coming soon: {artist} – {song}".
    - **With an `id`:** it shows a button, "▶ Play the clip from m:ss", or "from the start" when `start` is `null`. Pressing it:
      - loads `https://www.youtube.com/iframe_api` once (one shared promise; a script error goes to the fallback);
      - creates `new YT.Player` with `host: 'https://www.youtube-nocookie.com'`, `videoId: id` and `playerVars: { start: start ?? 0, rel: 0, playsinline: 1, autoplay: 1 }`.
    - **Player events:** `onReady` clears the watchdog and plays; `onError` goes to the fallback; a PLAYING state calls `onPlay()`. After `timeoutMs` without `onReady`, the watchdog goes to the fallback.
    - **Fallback:** "{artist} – {song}" and a link, "Listen on YouTube from m:ss", to `https://www.youtube.com/watch?v={id}&t={start ?? 0}s`, with `target="_blank"` and `rel="noopener"`.
    - `pause()` calls `pauseVideo()` if the player is ready.

- [ ] **Step 1: Write the failing test.** `formatTime(0) === '0:00'`, `formatTime(65) === '1:05'`, `formatTime(600) === '10:00'`.
- [ ] **Step 2: Watch it fail.** Run `npm run test:toolkit`. Expected: FAIL, because the module can't be found.
- [ ] **Step 3: Implement** `youtube.js`. `formatTime` must not touch browser globals at import time.
- [ ] **Step 4: Watch it pass.** Run `npm run test:toolkit`. Expected: pass.
- [ ] **Step 5: Check it in the browser.** On the dev server, mount with:
  - (a) `id: 'GzZWSrr5wFI', start: 30`: after pressing the button, it plays from 0:30;
  - (b) `id: 'xxxxxxxxxxx'`: the fallback appears within 8 s;
  - (c) `id: ''`: the "coming soon" text shows;
  - (d) a valid id with `timeoutMs: 1`: the fallback shows, with the correct link.
- [ ] **Step 6: Commit.**

```bash
git add public/toolkit/youtube.js tests/toolkit/youtube-format.test.mjs
git commit -m "feat(toolkit): privacy-enhanced YouTube clip with fallback"
```

### Task 11: The Recreate mode and page wiring

**Files:**
- Create: `public/toolkit/recreate.js`
- Modify: `public/toolkit/recreate.css`, `public/student-toolkit.html`, `src/components/StudioTrainerFrame.jsx`

**Interfaces:**
- Consumes: everything above.
- Produces:
  - `initRecreate(root, api, deps = { tasks, plugins, location })`. The module calls `initRecreate(document.getElementById('fxRec'), window.MTGToolkit)` when it loads.
  - `window.MTGToolkit` is defined inside the page's main script block, just before `route();` at line 1160. It's `{ ac, stopAll, setCurrent(c) /* stopAll(); current = c */, isPlaying(tool) /* !!current && current.tool === tool */, onStopAll(fn), store }`.

- [ ] **Step 1: Edit the page.**
  - **Line 289:** the fx seg becomes `<div class="seg mode" data-for="fx" style="max-width:560px;margin-bottom:16px"><button data-m="rec" class="on">Recreate the sound</button><button data-m="train">Trainer</button><button data-m="ref">Effects rack</button></div>`.
  - **Line 290:** insert `<div id="fxRec"><p class="small">Loading tasks…</p></div>`, and give `#fxTrain` the `hidden` attribute.
  - **Line 451:** `stopAll` gains a module-level `const stopHooks = []`, and calls each hook in a try/catch after stopping `current`.
  - **Line 948:** the mode switch shows the container whose suffix matches `{ train: 'Train', ref: 'Ref', rec: 'Rec' }[b.dataset.m]` and hides the others that exist. It keeps `stopAll()`, and `if (f === 'freq' && m === 'ref') drawFreq()`.
  - **Before line 1160:** add the bridge described above.
  - **`<head>`:** `<link rel="stylesheet" href="toolkit/recreate.css">`.
  - **After line 1162:** `<script type="module" src="toolkit/recreate.js"></script>`.
- [ ] **Step 2: Edit the app.** In `StudioTrainerFrame.jsx`, set the iframe to `allow="autoplay; fullscreen; encrypted-media; picture-in-picture"`.
- [ ] **Step 3: Implement the runner** in `recreate.js`, with its styles in `recreate.css`.
  - **List view:** one `.card` per `visibleTasks` entry, showing the title, "{artist} – {song}", the effect and plugin name, the spec tag, "Level n of 5", and a `.badge` reading "Draft" when it is one. With no tasks, it shows "No tasks yet."
  - **Task view:**
    - "← All tasks", then the header: title, reference and spec tag.
    - Level chips 1–5, with levels above `unlockedLevel` disabled.
    - ① Hear it: `mountYouTube` and `listenFor`.
    - ② Match it: the brief; a row with Play/Stop (`.pri`), "Hearing: Mystery | Yours", "Click: On | Off" and "{bpm} BPM"; a "New mystery" button on levels that have `random`; the panel, seeded with `plugin.defaults()` plus the level's locked target values; and "Submit" (`.pri`), "Attempt n" and a `.msg`.
  - **Play:**
    - The first statement in the handler is `const ctx = api.ac()`.
    - AudioBuffers are cached by `${id}:${pattern}:${bpm}`.
    - A looped source goes into `engine.input`, and `engine.output` goes to `ctx.destination`. A looped click buffer goes through its own gain to `ctx.destination`, so the click never reaches the delay.
    - It registers with `api.setCurrent({ tool: 'fxrec', src: { stop }, onstop })`.
    - The silent-switch tip shows on iOS, as in the other trainers.
    - `mountYouTube`'s `onPlay` stops toolkit audio without pausing the clip. A local flag stops the stop hook from pausing it.
  - **A/B:** `engine.set(hearing === 'mystery' ? resolved.target : panel.get(), resolved.bpm)`. Panel changes go through live while hearing Yours.
  - **Submit:**
    - `progress.recordAttempt`, then `markAttempt(plugin, resolved, panel.get())`.
    - On a fail, the `.msg` reads "n of m matched". After the second miss on this level it adds `hintLines`, plus `level.hint` if set.
    - On a pass: `progress.markPassed`. Show a table of the marked rows (control, yours, mystery, ✓/✗) and the full mystery settings; a reveal card (original, logic and source links, each computed with `bpm`); a "Start Quick-Fire 5" button, which mounts `mountQuickFire` with `drawQuickFire(task.quickfire, { level, seen: progress.seenQuestions(id), bpm })` and on `onDone` records the score and adds the seen ids. The button then reads "Try another Quick-Fire 5", so the check can be retaken from the level's results. Finally, "Next level".
  - **Changing level:** `api.stopAll()`, then `resolveLevel` with a fresh `rng`, reset the level's miss count, and `panel.set` from the defaults plus the locked targets.
  - **Leaving:** `api.onStopAll(() => yt && yt.pause())`. A `hashchange`, or a click on any `.seg.mode[data-for="fx"]` button, calls `qf && qf.cancel()`.
- [ ] **Step 4: Check the flow end to end** on the dev server's `/student-toolkit.html#fx`:
  - Recreate is selected, and the task card shows the "Draft" badge.
  - Level 1: Play makes `MTGToolkit.isPlaying('fxrec')` true and `ctx.state === 'running'`.
  - Set both Delay Times to the dotted 1/8, Feedback to 30 and Output Mix to the target, then Submit. Expect a pass, with the reveal shown.
  - The Quick-Fire runs 5 questions with a moving countdown.
- [ ] **Step 5: Check misses, unlocks and iOS.**
  - Two wrong submits on a level show hint lines naming the wrong control and its direction.
  - Level 2 unlocks after a pass, and is still unlocked after a reload.
  - The Play handler's first statement is `api.ac()`: read the code.
- [ ] **Step 6: Check that sound stops.** While playing, switch to `#comp`. `MTGToolkit.isPlaying('fxrec')` becomes false. Start the clip, switch Effects mode, and the clip pauses.
- [ ] **Step 7: Check that the Quick-Fire cancels.** During a Quick-Fire, switch to `#delay`. A `MutationObserver` on `#fxRec` sees 0 changes over 12 s.
- [ ] **Step 8: Check phones and the other trainers.**
  - At `resize_window` `mobile`, the list and task views don't scroll sideways (`scrollWidth <= innerWidth`). Reset to `desktop`.
  - The Trainer quiz and the Effects rack still work.
  - `#comp`, `#delay` and `#keys` load and play as before.
- [ ] **Step 9: Check inside the app.** With `npm run dev`, open the app, go to Studio Trainers → Effects Trainer, and confirm Recreate shows in the iframe and the YouTube clip plays there.
- [ ] **Step 10: Lint and test.** Run `npx eslint public/toolkit src/components/StudioTrainerFrame.jsx && npm run test:toolkit && npm run check:fx-tasks`. Expected: no errors.
- [ ] **Step 11: Commit.**

```bash
git add public/toolkit/recreate.js public/toolkit/recreate.css public/student-toolkit.html src/components/StudioTrainerFrame.jsx
git commit -m "feat(toolkit): Recreate the sound mode in the Effects trainer"
```

### Task 12: The reusable prompt and handover

**Files:**
- Create: `docs/effects-task-prompt.md`
- Modify: `docs/STUDENT_TOOLKIT_HANDOVER.md`

**Interfaces:**
- Consumes: the final file names, exports and validation rules from Tasks 3–11.

**The prompt.** It keeps Thor's three header lines (`EFFECT`, `LOGIC PLUGIN`, `REFERENCE TRACK`) and all six of the original sections, rewritten to point at real files:
- the worked example, `public/toolkit/tasks/delay-u2-streets.js` and `public/toolkit/plugins/stereo-delay.js`;
- the plugin interface, which is the export list from Tasks 3 and 4;
- the task rules from `validateTask`;
- the reference doc `docs/logic-plugins/<plugin>.md`. The tool reads the plugin off Logic when it can see Logic; otherwise it sets `verified: false` and lists questions for Thor;
- the Quick-Fire bank: about 25 entries, at least 5 per level, with `options[0]` correct and a one-line `explain`;
- status `'draft'`;
- the finish: run `npm run test:toolkit` and `npm run check:fx-tasks` and report any errors and unverified values.

It ends with "What changed from the original", which maps each of Thor's original instructions to its new line, including the two deliberate changes: the mystery is rendered live, and the bank is about 25 questions, not 15. It notes that compressor tasks will reuse this prompt once the compressor project adds goal-type tasks.

**The handover.** It says:
- the Claude artifact copy is retired, and `public/student-toolkit.html` is the only source;
- the new file map;
- how to add a task: run the prompt, run the checker, then Thor checks it and sets `status: 'live'` with `checked.by` and `checked.date`;
- how to preview drafts, with `?drafts=1`.

- [ ] **Step 1: Write both documents.**
- [ ] **Step 2: Check the paths.** Every path the prompt names exists: `for p in $(grep -o '[a-z/._-]*\.\(js\|md\|mjs\)' docs/effects-task-prompt.md | sort -u); do test -e "$p" || echo "MISSING $p"; done` prints nothing.
- [ ] **Step 3: Check the coverage.** Every instruction in spec §15 appears in the "What changed from the original" table.
- [ ] **Step 4: Commit.**

```bash
git add docs/effects-task-prompt.md docs/STUDENT_TOOLKIT_HANDOVER.md
git commit -m "docs: reusable effects task prompt and toolkit handover"
```
