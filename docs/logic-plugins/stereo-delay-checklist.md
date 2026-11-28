# Stereo Delay (Logic Pro 13): questions for Thor

The trainer's Stereo Delay panel has to use Logic's exact control names, menu options and ranges, and sound like the real plugin. Apple's Logic Pro 13 guide gives the control names, but not the values below.

Until these are answered, every Stereo Delay value in the trainer is marked **unverified**, and the checker (`npm run check:fx-tasks`) won't let the U2 task go live. The "Provisional" column shows what the trainer uses for now. Tests compare the plugin against that column, so changing a value here makes the tests point at what needs updating.

**How to answer:** insert Delay > Stereo Delay on any track. Note the defaults straight away, before touching anything, then fill in each `?`. Writing straight over the "Provisional" column is fine.

## 1. Controls

Names, menus and per-side layout come from Apple's guide. Everything in the Provisional column is my guess.

| Control (Apple's name) | Type | Per side? | Unit | Provisional min | Provisional max | Provisional default | Your values |
|---|---|---|---|---|---|---|---|
| Input | menu: Off, Left, Right, L + R, L − R | yes | – | – | – | Left (L side), Right (R side) | ? |
| Delay Time (Tempo Sync off) | knob and field | yes | ms | 0 | 10000 | 500 | ? |
| Delay Time (Tempo Sync on) | knob and field | yes | note | 1/64 | 1/1 | 1/8 | ? |
| Note | menu | yes | – | – | – | 1/16 | ? |
| Deviation | field | yes | % | −50 | 50 | 0 | ? |
| ÷2 / ×2 | buttons | yes | – | – | – | – | ? |
| Low Cut | slider and field | yes | Hz | 10 | 20000 | 10 | ? |
| High Cut | slider and field | yes | Hz | 10 | 20000 | 20000 | ? |
| Feedback | knob and field | yes | % | 0 | 100 | 25 | ? |
| Feedback Phase | button | yes | – | – | – | off | ? |
| Crossfeed Left to Right / Right to Left | knob and field | yes | % | 0 | 100 | 0 | ? |
| Crossfeed Phase | button | ? (one per side, or one for both) | – | – | – | off | ? |
| Routing | menu: Customized, Straight, Crossfeed, 90/10, 10/90, Ping Pong L/R, Pan L/R, Rotate L/R | no | – | – | – | Straight | ? |
| Tempo Sync | button | no | – | – | – | on | ? |
| Stereo Link | button | no | – | – | – | on | ? |
| Output Mix | slider and field | yes (Left, Right) | % | 0 | 100 | 50 | ? |

- Is there any other control on the main panel that isn't in this table? ?
- Which Extended Parameters are there? Just list the names. ?

## 2. Note menu and the synced Delay Time

- The Note menu options exactly as written, top to bottom. ?
  - Provisional: 1/1, 1/2, 1/2T, 1/4, 1/4T, 1/8, 1/8T, 1/16, 1/16T, 1/32, 1/32T, 1/64
- With Tempo Sync on and Note set to 1/16, does the Delay Time knob step in 1/16s (1/16, 2/16, 3/16 …) or jump between the note and dot positions? ?
- How does the Delay Time field show a dotted 1/8? For example "1/8.", "1/8 dotted" or "3/16". ?
  - Provisional: "1/8 dotted"
- What do the notes and dots around the knob select? ?

## 3. Deviation

- Unit (%, ms or ticks?) and range. ?
- Does it change the delay time as a percentage of the note (for example +10% makes a 1/4 at 120 BPM 550 ms)? ?

## 4. ÷2 and ×2

- With Tempo Sync off, does 500 ms ÷2 give 250 ms? ?
- With Tempo Sync on, what does a dotted 1/8 become after ÷2 and after ×2? ?

## 5. Routing options

For each option, what Input, Feedback, Crossfeed and Phase settings does it set?

| Option | Provisional | Your values |
|---|---|---|
| Straight | Input L = Left, Input R = Right, both Crossfeeds 0 | ? |
| Crossfeed | Input L = Left, Input R = Right, both Crossfeeds 50 | ? |
| 90/10 | not modelled yet | ? |
| 10/90 | not modelled yet | ? |
| Ping Pong L/R | Input L = L + R, Input R = Off, both Feedbacks 0, both Crossfeeds 50 | ? |
| Pan L/R | not modelled yet | ? |
| Rotate L/R | not modelled yet | ? |

- After choosing an option, does moving one of those controls switch Routing to "Customized"? ?
  - Provisional: yes

## 6. Stereo Link

- When the two sides start out different, does moving one side move the other by the same amount (the gap stays), or set both to the same value? ?
  - Provisional: the same amount, so the gap stays

## 7. Sound

Checking by ear is fine, or with a quick bounce of a single click.

- With Feedback at 0 and Output Mix at 100%, is the echo as loud as the dry click, quieter, or louder? ?
  - Provisional: as loud, so the wet gain is Output Mix ÷ 100
- Does the dry signal always pass at full level? (Is there a dry control anywhere?) ?
  - Provisional: full level, with no dry control
- With Feedback at 50%, is each repeat about half as loud as the one before (−6 dB)? ?
  - Provisional: yes, so each repeat's gain is Feedback ÷ 100
- Do Low and High Cut make each repeat duller than the last (inside the feedback loop), or the same for every repeat? ?
  - Provisional: inside the loop, 12 dB per octave
- What's the longest Delay Time in ms? ?
  - Provisional: 10000

## 8. Version

- Logic Pro version and date checked. ?
