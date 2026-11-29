// Playback for Recreate tasks: builds the dry source's AudioBuffer and wires the source, the
// plugin engine and the click together. Browser only.
import { renderSource } from './core/sources.js';

function bufferFrom(ctx, data) {
  const buf = ctx.createBuffer(1, data.length, ctx.sampleRate);
  buf.copyToChannel(data, 0);
  return buf;
}

// The dry sound for a resolved level: one of Thor's audio files, or a synth source rendered at
// the level's tempo. Buffers are cached, by URL for files.
export async function loadSource(ctx, source, bpm, cache = new Map()) {
  if (source.kind === 'file') {
    if (!cache.has(source.url)) {
      cache.set(source.url, (async () => {
        const response = await fetch(source.url);
        if (!response.ok) throw new Error(`Couldn't load ${source.url} (${response.status})`);
        return ctx.decodeAudioData(await response.arrayBuffer());
      })());
      cache.get(source.url).catch(() => cache.delete(source.url));
    }
    return cache.get(source.url);
  }
  const key = `${source.id}:${source.pattern}:${bpm}`;
  if (!cache.has(key)) {
    cache.set(key, bufferFrom(ctx, renderSource(source.id, { bpm, pattern: source.pattern, sampleRate: ctx.sampleRate }).data));
  }
  return cache.get(key);
}

// Loops the source through the engine, and the click into the engine's mixInput: after the
// effect but before its output limiter, so the click never reaches the effect and the page
// output never passes full scale.
export function connectPlayback(ctx, engine, { source, click, clickOn = true }) {
  const src = ctx.createBufferSource();
  src.buffer = source;
  src.loop = true;
  const clk = ctx.createBufferSource();
  clk.buffer = click;
  clk.loop = true;
  const clickGain = ctx.createGain();
  clickGain.gain.value = clickOn ? 0.6 : 0;
  src.connect(engine.input);
  engine.output.connect(ctx.destination);
  clk.connect(clickGain).connect(engine.mixInput);
  return {
    start(at) {
      src.start(at);
      clk.start(at);
    },
    setClick(on) {
      clickGain.gain.setTargetAtTime(on ? 0.6 : 0, ctx.currentTime, 0.02);
    },
    stop() {
      for (const node of [src, clk]) { try { node.stop(); } catch { /* not started */ } }
      engine.dispose();
      clickGain.disconnect();
    },
  };
}
