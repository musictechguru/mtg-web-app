# Student Toolkit (Studio Trainers): handover

Added 25 Nov 2026. Nothing has been committed or deployed.

## What was added
- `public/student-toolkit.html`: one self-contained page (HTML/CSS/JS, no external audio files) with 11 tools:
  `#ear` EQ ear trainer, `#comp` compressor trainer, `#gate` noise gate trainer, `#synth` synth trainer,
  `#mix` mixing trainer, `#delay` delay trainer, `#freq` frequency trainer, `#terms` terminology checker,
  `#keys` Logic Pro shortcuts (Logic 13 vs 10–12 decks), `#samp` sampler trainer (quiz + hands-on sampler with loop challenge),
  `#fx` effects trainer (listen-and-name quiz + 9-effect rack).
  - All audio is synthesised in the browser with the Web Audio API (demo songs, gate mic sources, delay/frequency tests).
  - `?embed=1` hides the toolkit's own sidebar for use inside the app; the URL hash selects the tool.
  - Terminology checker uses 273 terms extracted from `public/Music_Tech_Dictionary_COMPLETE.md` (embedded as a JSON array, `const DICT`).
  - Progress and best scores are stored in `localStorage` (keys prefixed `mtg_`), not Supabase.
- `src/components/StudioTrainerFrame.jsx`: back button + title + iframe of `/student-toolkit.html?embed=1#<tool>`.
- `src/App.jsx` (about 36 added lines):
  - `STUDIO_TRAINERS` array (near the lazy imports) and a lazy import of `StudioTrainerFrame`.
  - Deep links: `?quiz=trainer_<tool>` (e.g. `?quiz=trainer_mix`) opens that trainer.
  - New "Studio Trainers" sidebar section after the 24-Week Revision Planner button.
  - New `activeItem.type === 'studio_trainer'` render branch before `timetable_builder`.

## To test
1. `npm run dev`, open the app, and click each item under Studio Trainers.
2. Press Play on the audio tools (browsers need a click before audio starts). On iPhone, turn the silent switch off.
3. Check the Vercel preview: `cleanUrls` redirects `/student-toolkit.html` to `/student-toolkit`; the query and hash should survive.

## Possible next steps
- Premium gating: add `<script src="/mtg-quiz-paywall.js"></script>` to the toolkit, or gate in `StudioTrainerFrame` with `currentUser?.is_premium` like other premium items.
- Save scores to Supabase / Teacher Dashboard: currently localStorage only. Either postMessage scores from the iframe to the parent app, or port each trainer to a React component.
- Add the `?quiz=trainer_*` URLs to `public/sitemap.xml` if they should be indexed.
- Logic shortcuts were checked against Apple's Logic Pro User Guide key command tables and the Logic Pro 13.0 release notes (Nov 2026). Recheck after future Logic updates.
- Keep a copy of the editable source: the live Claude artifact "Music Tech Guru Student Toolkit" is the same page (without the embed rule).
