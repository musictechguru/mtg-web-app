// "Hear it": the reference clip in YouTube's privacy-enhanced player. If the player can't start
// (a school network blocking YouTube, embedding switched off, a bad id), it falls back to the
// song name and a link that opens the video at the right moment.

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function watchUrl(id, start) {
  return `https://www.youtube.com/watch?v=${encodeURIComponent(id)}&t=${Math.max(0, Math.floor(start || 0))}s`;
}

let apiPromise = null;
function loadApi() {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    if (window.YT && window.YT.Player) return resolve(window.YT);
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof previous === 'function') previous();
      resolve(window.YT);
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = () => {
      apiPromise = null;
      reject(new Error('The YouTube player could not load'));
    };
    document.head.appendChild(script);
  });
  return apiPromise;
}

// A PLAYING report this soon after the trainer paused the clip is stale (the player was still
// starting), so it is paused again rather than treated as the student pressing play.
const STALE_MS = 1500;

export function mountYouTube(el, { id, start = null, artist, song, onPlay, timeoutMs = 8000, clock = () => Date.now() }) {
  const title = `${artist} – ${song}`;
  let player = null, ready = false, finished = false, watchdog = null;
  let wanted = false, pausedAt = -Infinity; // does the student still want the clip playing?

  const stopPlayer = () => {
    clearTimeout(watchdog);
    try { if (player) player.destroy(); } catch { /* the player was never created */ }
    player = null;
    ready = false;
  };

  function fallback() {
    if (finished) return;
    finished = true;
    stopPlayer();
    el.innerHTML = `<div class="rec-clip-fallback">
      <b>${esc(title)}</b>
      <p class="small">The clip can't play here. Some school networks block YouTube.</p>
      <a class="rec-clip-link" href="${esc(watchUrl(id, start))}" target="_blank" rel="noopener">Listen on YouTube from ${formatTime(start ?? 0)}</a>
    </div>`;
  }

  if (!id) {
    el.innerHTML = `<p class="small rec-clip-soon">Clip coming soon: ${esc(title)}</p>`;
    return { pause() {}, destroy() { el.innerHTML = ''; } };
  }

  el.innerHTML = `<button class="rec-clip-play">▶ Play the clip ${start == null ? 'from the start' : `from ${formatTime(start)}`}</button>`;
  el.querySelector('button').addEventListener('click', async () => {
    wanted = true;
    el.innerHTML = '<div class="rec-clip-frame"><div></div></div>';
    watchdog = setTimeout(fallback, timeoutMs);
    let YT;
    try { YT = await loadApi(); } catch { return fallback(); }
    if (finished) return;
    player = new YT.Player(el.querySelector('.rec-clip-frame > div'), {
      host: 'https://www.youtube-nocookie.com',
      videoId: id,
      width: '100%',
      height: '100%',
      playerVars: { start: start ?? 0, rel: 0, playsinline: 1 },
      events: {
        onReady: e => {
          if (finished) return;
          clearTimeout(watchdog);
          ready = true;
          if (wanted) e.target.playVideo();
        },
        onError: () => fallback(),
        onStateChange: e => {
          if (e.data !== YT.PlayerState.PLAYING) return;
          if (!wanted && clock() - pausedAt < STALE_MS) {
            try { (e.target || player).pauseVideo(); } catch { /* player already gone */ }
            return;
          }
          wanted = true;
          if (onPlay) onPlay();
        },
      },
    });
  });

  return {
    pause() {
      wanted = false;
      pausedAt = clock();
      if (!ready || !player) return;
      try { player.pauseVideo(); } catch { /* player already gone */ }
    },
    destroy() {
      finished = true;
      stopPlayer();
      el.innerHTML = '';
    },
  };
}
