// Playback check. Run in the toolkit page on the dev server (built-in browser javascript_tool),
// the same way as engine-check.js. Returns a JSON report; every check must have pass: true.
await (async () => {
  const t = Date.now();
  const { default: sd } = await import(`/toolkit/plugins/stereo-delay.js?t=${t}`);
  const { connectPlayback, loadSource } = await import(`/toolkit/playback.js?t=${t}`);
  const { renderClick } = await import(`/toolkit/core/sources.js?t=${t}`);
  const SR = 44100;
  const report = {};

  {
    // (a) Worst case at the page output: a looping source and the click, with Feedback and
    // Crossfeed at 100 % on both sides, both Phase buttons on and Output Mix at 100 %.
    const seconds = 30, bpm = 125;
    const ctx = new OfflineAudioContext(2, SR * seconds, SR);
    const engine = await sd.createEngine(ctx);
    engine.set({
      ...sd.defaults(), tempoSync: true, 'L.delaySync': 1, 'R.delaySync': 1,
      'L.feedback': 100, 'R.feedback': 100, 'L.crossfeed': 100, 'R.crossfeed': 100,
      'L.feedbackPhase': true, 'R.feedbackPhase': true, 'L.crossfeedPhase': true, 'R.crossfeedPhase': true,
      'L.outputMix': 100, 'R.outputMix': 100,
    }, bpm);
    const source = await loadSource(ctx, { kind: 'synth', id: 'clean-guitar', pattern: 'eighths' }, bpm);
    const clickData = renderClick({ bpm, sampleRate: SR });
    const click = ctx.createBuffer(1, clickData.length, SR);
    click.copyToChannel(clickData, 0);
    connectPlayback(ctx, engine, { source, click, clickOn: true }).start(0);
    const out = await ctx.startRendering();
    let max = 0, over = 0;
    for (let c = 0; c < 2; c++) for (const v of out.getChannelData(c)) { const a = Math.abs(v); if (a > max) max = a; if (a > 1) over++; }
    report.a = { max: +max.toFixed(4), samplesOverFullScale: over, pass: max <= 1 };
  }

  {
    // (b) One of Thor's stems loads as the dry sound.
    const ctx = new OfflineAudioContext(2, SR, SR);
    let result;
    try {
      const buf = await loadSource(ctx, { kind: 'file', url: '/Audio/Audio_effect_quiz_audio/guitar-dry.mp3' }, 96);
      result = { seconds: +buf.duration.toFixed(2), pass: buf.duration > 1 };
    } catch (e) {
      result = { error: e.message, pass: false };
    }
    report.b = result;
  }

  report.pass = ['a', 'b'].every(k => report[k].pass);
  return JSON.stringify(report);
})();
