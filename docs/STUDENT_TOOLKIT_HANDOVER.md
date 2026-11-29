# Student Toolkit (Studio Trainers): handover

The first toolkit was added on 25 Nov 2026. The Effects trainer's "Recreate the sound" mode was added on 28 Nov 2026, on branch `feat/fx-recreate-the-sound`. Neither has been deployed yet.

## Where the source lives

**`public/student-toolkit.html` in this repo is the only source of the toolkit.** The Claude artifact "Music Tech Guru Student Toolkit" was an earlier editable copy and is now retired; it's been left as it was, not deleted. Don't edit the artifact and paste it over the repo file: that would wipe out the Recreate mode, the `window.MTGToolkit` bridge and the module tag that loads `toolkit/recreate.js`.

## What the toolkit has

`public/student-toolkit.html` is one page (HTML, CSS and JS) with 11 tools:
- `#ear`: EQ ear trainer
- `#comp`: compressor trainer
- `#gate`: noise gate trainer
- `#synth`: synth trainer
- `#mix`: mixing trainer
- `#delay`: delay trainer
- `#freq`: frequency trainer
- `#terms`: terminology checker
- `#keys`: Logic Pro shortcuts (Logic 13 vs 10–12 decks)
- `#samp`: sampler trainer (quiz, plus a hands-on sampler with a loop challenge)
- `#fx`: effects trainer, with three modes:
  - **Recreate the sound** (new). It only appears, and becomes the mode the page opens on, once a visitor has a task to see. Until the U2 task is live, the live site keeps opening on Trainer;
  - **Trainer** (a listen-and-name quiz);
  - **Effects rack** (nine effects).

None of these trainers may be removed when the toolkit changes. `tests/toolkit/trainers.test.mjs` fails in any of these cases:
- a trainer goes missing from the page, its sidebar link or its route;
- a trainer goes missing from the app's Studio Trainers list;
- the Sampler, Effects, Delay or Frequency trainer loses one of its modes.

`npm run build` and `npm run build:mobile` run this test before building, so a deploy that drops a trainer fails. To run it on its own, use `npm run check:trainers`.

Some general points:
- All audio is synthesised in the browser with the Web Audio API.
- `?embed=1` hides the toolkit's own sidebar for use inside the app. The URL hash selects the tool.
- The terminology checker uses 273 terms from `public/Music_Tech_Dictionary_COMPLETE.md` (`const DICT` in the page).
- Progress and best scores are stored in `localStorage` (keys start with `mtg_`), not Supabase. Recreate progress is saved as `mtg_rec_<taskId>`.

In the app:
- `src/components/StudioTrainerFrame.jsx` shows the iframe. It allows `autoplay; fullscreen; encrypted-media; picture-in-picture`, so the YouTube clip can play inside it.
- `src/App.jsx` has the `STUDIO_TRAINERS` list, the `?quiz=trainer_<tool>` deep links and the "Studio Trainers" sidebar section.
- The Effects Trainer is premium. Only `ear` and `freq` are free.

## Recreate the sound: how it works

A student picks a task and gets five levels. Each level has the same parts:
- **Hear it:** the reference clip, in YouTube's privacy-enhanced player. If YouTube is blocked or the clip won't play, a link appears instead.
- **Match it:** a dry sound plays through a hidden setting of a Logic plugin, on a panel laid out like Logic's.
  - A **Mystery/Yours** switch compares the student's setting with the hidden one.
  - **Submit** marks it. After two misses, hints say which control is off and in which direction.
- **On a pass:** a marks table, the full mystery setting, a "How it was done" reveal and a **Quick-Fire 5** (five 10-second questions, with a "More time" option for 15 seconds). The next level unlocks.

## Files

| File | What it does |
|---|---|
| `public/toolkit/recreate.js` and `public/toolkit/recreate.css` | The Recreate mode: task list, task view and styles |
| `public/toolkit/panel.js` | Draws a Logic-style panel from a plugin definition |
| `public/toolkit/quickfire.js` | Quick-Fire 5 (shared, so the Compressor and Mix trainers can use it later) |
| `public/toolkit/youtube.js` | The clip player and its fallback |
| `public/toolkit/plugins/stereo-delay.js` | Logic's Stereo Delay: controls, maths and sound engine |
| `public/toolkit/plugins/index.js` | List of plugins |
| `public/toolkit/tasks/delay-u2-streets.js` | The U2 "Where the Streets Have No Name" task (draft) |
| `public/toolkit/tasks/index.js` | List of tasks |
| `public/toolkit/playback.js` | Loads the dry sound (synth or audio file) and wires source, engine and click |
| `public/toolkit/core/` | Pure logic, tested in Node: note maths, marking, levels and start settings, sources, Quick-Fire draws, validation, progress, settings, draft visibility, knob maths |
| `scripts/check-fx-tasks.mjs` | Checks every task (`npm run check:fx-tasks`); also run by `npm run build` |
| `tests/toolkit/` | Node tests (`npm run test:toolkit`), plus browser checks in `tests/toolkit/browser/` (engine, playback, start-up). Run each one with the built-in browser's script tool on the dev server |
| `docs/effects-task-prompt.md` | The reusable prompt for adding a task |
| `docs/logic-plugins/stereo-delay-checklist.md` | Stereo Delay values still to confirm in Logic |

## Adding a task

1. Fill in the three lines at the top of `docs/effects-task-prompt.md`, then run it in Antigravity or Claude Code at the repo root.
2. Run `npm run test:toolkit` and `npm run check:fx-tasks`. The checker must show `✓ <task id>: 0 errors`.
3. Preview the draft (see below), play every level, and check the facts, the reveal and the clip.
4. To publish it, set `status: 'live'` and fill in `checked: { by: 'Thor', date: 'YYYY-MM-DD' }`. The checker refuses a live task while it still has:
   - no YouTube id or start time;
   - no `checked.by` or `checked.date`;
   - any unverified plugin values;
   - anything left in the plugin's `provisional` list.

   This is enforced in two places:
   - `npm run build` and `npm run build:mobile` run the checker first, so a broken task stops the deploy;
   - the page itself never shows a live task that fails the checker.

Each task can set a `start` for the student's panel. The checker warns if any marked control already matches an answer from that start, because a student could then pass without touching it.

## Previewing drafts

Draft tasks show in two places:
- on a local development server, such as `npm run dev` at `localhost:5173`;
- on any page whose URL has `drafts=1`. On the live site that means opening `/student-toolkit?drafts=1#fx`.

The phone apps serve the page from `https://localhost` with no port, so they count as the live site and never show drafts. Students on the normal page only see live tasks.

## Still to do before the U2 task can go live

- **Stereo Delay values:** answer the questions in `docs/logic-plugins/stereo-delay-checklist.md` from Logic Pro 13. They cover control ranges, defaults, the Note menu, Deviation, Routing presets and how the plugin sounds. Then:
  - update `public/toolkit/plugins/stereo-delay.js` (each assumption is marked PROVISIONAL);
  - set `verified: true` on each value you confirmed;
  - empty its `provisional` list;
  - run the tests.
- **The clip:** pick its start time and fill it in as `reference.start` in `public/toolkit/tasks/delay-u2-streets.js`.
- **The facts:** check the level 4 figures, the reveal text and the Quick-Fire answers.

## To test

1. Run `npm run dev` and open `/student-toolkit.html#fx` for the toolkit on its own.
2. Inside the app, open Studio Trainers → Effects Trainer. This needs a premium login.
3. Press Play on the audio tools: browsers need a click before audio starts. On an iPhone, turn the silent switch off.
4. On the Vercel preview, check that `cleanUrls` redirects `/student-toolkit.html` to `/student-toolkit` and that the query and hash survive. The `toolkit/*.js` modules load relative to the page.

## Possible next steps

- **Compressor trainer goal tasks**, such as "6 dB of gain reduction on the kick". This is the next project. It needs a custom compressor engine, because the browser's built-in compressor adds hidden make-up gain and has no sidechain input.
- **Quick-Fire 5 on the Mixing trainer.**
- **Teacher Dashboard:** send trainer scores to Supabase, by posting messages from the iframe to the app.
- **Sitemap:** add the `?quiz=trainer_*` URLs to `public/sitemap.xml` if they should be indexed.
- **Logic shortcuts:** these were checked against Apple's Logic Pro User Guide key command tables and the Logic Pro 13.0 release notes (Nov 2026). Recheck them after future Logic updates.
