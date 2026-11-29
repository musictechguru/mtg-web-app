import test from 'node:test';
import assert from 'node:assert/strict';

// A stand-in for YouTube's IFrame API: records what the clip player asks it to do.
class FakePlayer {
  constructor(target, opts) {
    FakePlayer.last = this;
    this.opts = opts;
    this.calls = [];
  }
  playVideo() { this.calls.push('play'); }
  pauseVideo() { this.calls.push('pause'); }
  destroy() { this.calls.push('destroy'); }
}
globalThis.window = { YT: { Player: FakePlayer, PlayerState: { PLAYING: 1, PAUSED: 2 } } };
const { mountYouTube } = await import('../../public/toolkit/youtube.js');

function fakeEl() {
  const el = {
    innerHTML: '',
    pressClip: null,
    querySelector(selector) {
      if (selector === 'button') return { addEventListener: (type, fn) => { el.pressClip = fn; } };
      return { selector };
    },
  };
  return el;
}

async function openClip() {
  const el = fakeEl();
  let plays = 0, now = 0;
  const clip = mountYouTube(el, {
    id: 'GzZWSrr5wFI', start: 30, artist: 'U2', song: 'Where the Streets Have No Name',
    onPlay: () => { plays++; }, timeoutMs: 60000, clock: () => now,
  });
  await el.pressClip();
  return { clip, player: FakePlayer.last, plays: () => plays, wait: ms => { now += ms; } };
}

test('the player uses the privacy-enhanced host and the start time, and leaves starting to the clip player', async () => {
  const { clip, player } = await openClip();
  assert.equal(player.opts.host, 'https://www.youtube-nocookie.com');
  assert.equal(player.opts.playerVars.start, 30);
  assert.equal(player.opts.playerVars.autoplay, undefined);
  clip.destroy();
});

test('the clip plays when the player is ready, and a PLAYING report reaches the trainer', async () => {
  const { clip, player, plays } = await openClip();
  player.opts.events.onReady({ target: player });
  assert.deepEqual(player.calls, ['play']);
  player.opts.events.onStateChange({ data: 1 });
  assert.equal(plays(), 1);
  clip.destroy();
});

test('pausing before the player is ready stops the clip from starting', async () => {
  const { clip, player } = await openClip();
  clip.pause();
  player.opts.events.onReady({ target: player });
  assert.ok(!player.calls.includes('play'), player.calls.join(','));
  clip.destroy();
});

test('a PLAYING report just after a pause is paused again and does not stop the loop', async () => {
  const { clip, player, plays } = await openClip();
  player.opts.events.onReady({ target: player });
  clip.pause();
  player.opts.events.onStateChange({ data: 1 });
  assert.deepEqual(player.calls, ['play', 'pause', 'pause']);
  assert.equal(plays(), 0);
  clip.destroy();
});

test('pressing play inside the player later counts as a real play', async () => {
  const { clip, player, plays, wait } = await openClip();
  player.opts.events.onReady({ target: player });
  clip.pause();
  wait(5000);
  player.opts.events.onStateChange({ data: 1 });
  assert.equal(plays(), 1);
  clip.destroy();
});
