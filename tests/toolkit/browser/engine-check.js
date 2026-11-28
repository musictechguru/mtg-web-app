// Stereo Delay engine check. Run in the toolkit page on the dev server, for example with the
// built-in browser's javascript_tool. It renders a click through the engine offline and returns
// a JSON report; every check must have pass: true. Expected levels use the PROVISIONAL laws in
// docs/logic-plugins/stereo-delay-checklist.md (wet = Output Mix / 100, repeat gain = Feedback / 100).
await (async () => {
  const { default: sd } = await import('/toolkit/plugins/stereo-delay.js');
  const SR = 44100;

  async function render(settings, { seconds = 2, bpm = 125 } = {}) {
    const frames = Math.round(SR * seconds);
    const ctx = new OfflineAudioContext(2, frames, SR);
    const buf = ctx.createBuffer(1, frames, SR);
    buf.getChannelData(0)[Math.round(0.1 * SR)] = 0.5;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const eng = await sd.createEngine(ctx);
    eng.set({ ...sd.defaults(), ...settings }, bpm);
    src.connect(eng.input);
    eng.output.connect(ctx.destination);
    src.start(0);
    const out = await ctx.startRendering();
    return [out.getChannelData(0), out.getChannelData(1)];
  }

  function peak(d, fromMs, toMs) {
    let level = 0, at = -1;
    const end = Math.min(d.length, Math.round((toMs * SR) / 1000));
    for (let i = Math.round((fromMs * SR) / 1000); i < end; i++) {
      const a = Math.abs(d[i]);
      if (a > level) { level = a; at = i; }
    }
    return { level, ms: (at * 1000) / SR };
  }
  const db = (a, b) => 20 * Math.log10(a / b);
  const near = (a, b, tol) => Math.abs(a - b) <= tol;

  const base = {
    tempoSync: true, stereoLink: true,
    'L.delaySync': 0.75, 'R.delaySync': 0.75,
    'L.feedback': 0, 'R.feedback': 0,
    'L.outputMix': sd.outputMixFor(1), 'R.outputMix': sd.outputMixFor(1),
  };
  const report = {};

  {
    const [l, r] = await render(base);
    const dryL = peak(l, 90, 110), dryR = peak(r, 90, 110), echoL = peak(l, 300, 700), echoR = peak(r, 300, 700);
    report.a = {
      dryMs: dryL.ms, echoMsL: echoL.ms, echoMsR: echoR.ms, echoVsDryDb: db(echoL.level, dryL.level),
      pass: near(dryL.ms, 100, 1) && near(dryR.ms, 100, 1) && near(echoL.ms, 460, 1) && near(echoR.ms, 460, 1)
        && near(db(echoL.level, dryL.level), 0, 0.5),
    };
  }
  {
    const [l] = await render({ ...base, 'L.feedback': 50, 'R.feedback': 50 });
    const e1 = peak(l, 440, 480), e2 = peak(l, 800, 840), e3 = peak(l, 1160, 1200);
    report.b = {
      e1Ms: e1.ms, e2Ms: e2.ms, e3Ms: e3.ms, secondVsFirstDb: db(e2.level, e1.level),
      pass: near(e2.ms, 820, 1) && near(e3.ms, 1180, 1) && near(db(e2.level, e1.level), db(0.5, 1), 0.5),
    };
  }
  {
    const [l, r] = await render({ ...base, stereoLink: false, 'L.delaySync': 1.125, 'R.delaySync': 0.75 });
    const eL = peak(l, 300, 900), eR = peak(r, 300, 600);
    report.c = { echoMsL: eL.ms, echoMsR: eR.ms, pass: near(eL.ms, 640, 1) && near(eR.ms, 460, 1) };
  }
  {
    const [l, r] = await render({
      ...base,
      'L.feedback': 100, 'R.feedback': 100, 'L.crossfeed': 100, 'R.crossfeed': 100,
      'L.feedbackPhase': true, 'R.feedbackPhase': true, 'L.crossfeedPhase': true, 'R.crossfeedPhase': true,
    }, { seconds: 10 });
    let max = 0, nan = false;
    for (const d of [l, r]) for (const v of d) { if (Number.isNaN(v)) nan = true; else max = Math.max(max, Math.abs(v)); }
    const first = Math.max(peak(l, 150, 1150).level, peak(r, 150, 1150).level);
    const last = Math.max(peak(l, 9000, 10000).level, peak(r, 9000, 10000).level);
    report.d = { max, nan, firstSecondPeak: first, lastSecondPeak: last, pass: !nan && max <= 1 && last <= first };
  }
  {
    const [l, r] = await render({ ...base, 'L.feedback': 40, 'R.feedback': 40 });
    let identical = true;
    for (let i = 0; i < l.length; i++) if (l[i] !== r[i]) { identical = false; break; }
    report.e = { identical, pass: identical };
  }

  {
    // (f) A non-finite value (for example a NaN delay) is ignored rather than breaking the update.
    const ctx = new OfflineAudioContext(2, SR, SR);
    const eng = await sd.createEngine(ctx);
    let threw = null;
    try { eng.set({ ...sd.defaults(), ...base, 'L.delaySync': NaN }, 125); } catch (e) { threw = e.message; }
    report.f = { threw, pass: threw === null };
  }

  report.pass = ['a', 'b', 'c', 'd', 'e', 'f'].every(k => report[k].pass);
  return JSON.stringify(report);
})();
