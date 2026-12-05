/* Watch page — player shell + episode list. */
import { PROVIDERS, DEFAULT_PROVIDER, DEFAULT_AUDIO, STREAM_URL, resolveStream } from './config.js';
import {
  api, title, altTitle, plainText, availableEpisodeCount, formatLabel, statusLabel, mediaHref, scoreLabel, officialLinks,
} from './api.js';
import { mountChrome, esc, icon, historyStore, toast, watchlist } from './ui.js';

mountChrome({ active: 'watch.html' });

const params = new URLSearchParams(location.search);
const id = Number(params.get('id'));
const episodeFrom = (value) => {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 1;
};
const episode = episodeFrom(params.get('ep'));

const video = document.getElementById('video');
const poster = document.getElementById('poster');
const fill = document.getElementById('fill');
const timeEl = document.getElementById('time');
const pp = document.getElementById('pp');

let media = null;
let episodes = [];
let current = episode;
let audio = localStorage.getItem('deidrasm-audio') || DEFAULT_AUDIO;
let providerId = params.get('server') || localStorage.getItem('deidrasm-provider') || DEFAULT_PROVIDER;
if (!PROVIDERS.some((p) => p.id === providerId)) {
  providerId = DEFAULT_PROVIDER;
}
let malId = null;
let tmdbId = null;
let dubbedEpisodes = 0;

async function checkEnglishDub(anilistId) {
  const cacheKey = `deidrasm-dub:v2:${anilistId}`;
  const cacheTtl = 12 * 60 * 60 * 1000;
  try {
    const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
    if (cached && Date.now() - cached.checkedAt < cacheTtl) {
      return Number.isFinite(cached.dubbedEpisodes) ? cached.dubbedEpisodes : 0;
    }
  } catch { /* ignore invalid cached data */ }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`https://api.anidub.moe/v1/anime/${anilistId}?language=en`, {
      signal: controller.signal,
    });
    if (!res.ok) return false;
    const dub = (await res.json())?.dub;
    const count = Number.isFinite(dub?.dubbedEpisodes) ? Math.max(0, dub.dubbedEpisodes) : 0;
    const hasDub = dub?.status === 'dubbed' || dub?.status === 'in_production';
    const availableEpisodes = hasDub ? count : 0;
    localStorage.setItem(cacheKey, JSON.stringify({ dubbedEpisodes: availableEpisodes, checkedAt: Date.now() }));
    return availableEpisodes;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

const fmt = (s) => {
  if (!Number.isFinite(s)) return '0:00';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
};

function streamFor(ep) {
  if (typeof resolveStream === 'function') return resolveStream(id, ep) || '';
  return STREAM_URL || '';
}

const activeProvider = () => PROVIDERS.find((p) => p.id === providerId) || PROVIDERS[0];

/* Build the iframe URL for one provider, or '' when it lacks its required id. */
function embedFor(ep, type, provider = activeProvider()) {
  if (!media) return '';
  if (!provider?.url) return '';

  if (provider.needs === 'malid' && !malId) return '';
  if (provider.needs === 'tmdbid' && !tmdbId) return '';
  if (!media.id) return '';

  const template = provider.urlMovie && media.format === 'MOVIE' ? provider.urlMovie : provider.url;
  const season = String(media.seasonYear && media.season ? seasonNumber(media) : 1);

  return template
    .replaceAll('{anilistid}', String(media.id))
    .replaceAll('{malid}', String(malId ?? ''))
    .replaceAll('{tmdbid}', String(tmdbId ?? ''))
    .replaceAll('{season}', season)
    .replaceAll('{number}', String(ep))
    .replaceAll('{ep}', String(ep))
    .replaceAll('{type}', type)
    .replaceAll('{isDub}', type === 'dub' ? 'true' : 'false');
}

/* VidNest takes TMDB ids and exposes a title search. We try several title
   variants (english / romaji / season-stripped) against both endpoints, score
   the results, and cache the winner so repeat views cost nothing. */
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const stripSeason = (s) => String(s || '')
  .replace(/\((?:season|part|cour)\s*\d+\)/gi, ' ')
  .replace(/\b(?:season|part|cour)\s*\d+\b/gi, ' ')
  .replace(/\b\d+(?:st|nd|rd|th)\s+season\b/gi, ' ')
  .replace(/\s{2,}/g, ' ')
  .trim();

async function vidnestSearch(name, endpoint) {
  try {
    const res = await fetch(`https://vidnest.pro/api/discover/${endpoint}?query=${encodeURIComponent(name)}&limit=20`);
    if (!res.ok) return [];
    const list = (await res.json())?.data || [];
    return list.filter((x) => x?.tmdbid);
  } catch { return []; }
}

async function resolveTmdbId(names, preferTv) {
  const variants = [...new Set(names.map(stripSeason).filter(Boolean))];
  const endpoints = preferTv ? ['tv', 'movies'] : ['movies', 'tv'];
  let best = null;

  for (const name of variants) {
    const target = norm(name);
    if (!target) continue;
    for (const endpoint of endpoints) {
      const cacheKey = `deidrasm-tmdb:${endpoint}:${target}`;
      const cached = localStorage.getItem(cacheKey);
      if (cached) return { id: Number(cached), endpoint };

      const list = await vidnestSearch(name, endpoint);
      for (const x of list) {
        const t = norm(x.orig_title);
        let score = 0;
        if (t === target) score = 3;
        else if (t.startsWith(target) || target.startsWith(t)) score = 2;
        else if (t.includes(target) || target.includes(t)) score = 1;
        if (score && (!best || score > best.score)) best = { id: x.tmdbid, endpoint, score, title: x.orig_title };
      }
      if (best?.score >= 3) {
        localStorage.setItem(`deidrasm-tmdb:${best.endpoint}:${target}`, String(best.id));
        return best;
      }
    }
  }

  /* only trust exact or prefix matches — a loose substring hit can silently
     point at the wrong show, which is worse than showing "no source" */
  if (best && best.score >= 2) {
    localStorage.setItem(`deidrasm-tmdb:${best.endpoint}:${norm(variants[0])}`, String(best.id));
    return best;
  }
  return null;
}

function seasonNumber(m) {
  const match = /season\s*(\d+)/i.exec(title(m));
  return match ? Number(match[1]) : 1;
}

/* MAL ids come from AniList when available; otherwise ask the local server,
   which proxies api.myanimelist.net (that API sends no CORS headers). */
async function resolveMalId(name) {
  if (media?.idMal) return media.idMal;
  const key = `deidrasm-mal:${name}`;
  const cached = localStorage.getItem(key);
  if (cached) return Number(cached) || null;
  try {
    const res = await fetch(`/api/mal?q=${encodeURIComponent(name)}`);
    if (!res.ok) return null;
    const json = await res.json();
    if (json?.id) {
      localStorage.setItem(key, String(json.id));
      return json.id;
    }
  } catch { /* static hosting: no proxy available */ }
  return null;
}

function renderEpisodes() {
  const list = document.getElementById('ep-list');
  const total = episodes.length;
  document.getElementById('eps-count').textContent = `${total} episodes`;
  list.innerHTML = total
    ? `<div class="ep-grid">` + episodes.map((e) => `
      <a class="ep-tile ${e.n === current ? 'current' : ''}" href="/watch.html?id=${id}&ep=${e.n}" data-ep="${e.n}">${e.n}</a>`).join('') + `</div>`
    : '<div class="empty">No released episodes yet.</div>';

  list.querySelectorAll('.ep-tile').forEach((row) => {
    row.addEventListener('click', (e) => {
      e.preventDefault();
      go(Number(row.dataset.ep));
    });
  });

  const cur = list.querySelector('.current');
  if (cur) {
    const listRect = list.getBoundingClientRect();
    const curRect = cur.getBoundingClientRect();
    if (curRect.top < listRect.top) list.scrollTop -= listRect.top - curRect.top;
    else if (curRect.bottom > listRect.bottom) list.scrollTop += curRect.bottom - listRect.bottom;
  }
}

function paintMeta() {
  document.getElementById('watch-title').textContent = `${title(media)} — Episode ${current}`;
  document.getElementById('watch-sub').innerHTML = [
    formatLabel(media.format),
    statusLabel(media.status),
    media.episodes ? `${media.episodes} episodes` : '',
    media.averageScore ? `★ ${media.averageScore}` : '',
  ].filter(Boolean).map((x) => `<span class="chip" style="height:24px;padding:0 10px;font-size:11px;margin-right:6px">${esc(x)}</span>`).join('');
  document.getElementById('watch-desc').textContent = plainText(media.description);

   const linksHost = document.getElementById('watch-links');
  if (linksHost) linksHost.innerHTML = '';

  const inList = watchlist().has(media.id);
  const nextAiringEpisode = Number(media.nextAiringEpisode?.episode);
  const lastReleasedEpisode = Number.isFinite(nextAiringEpisode) && nextAiringEpisode > 0
    ? nextAiringEpisode - 1
    : (media.status === 'FINISHED' && Number.isFinite(media.episodes) ? media.episodes : Infinity);
  const hasDubForEpisode = current <= dubbedEpisodes && current <= lastReleasedEpisode;
  if (audio === 'dub' && !hasDubForEpisode) { audio = 'sub'; localStorage.setItem('deidrasm-audio', 'sub'); }
   const usable = PROVIDERS.filter((p) => embedFor(current, audio, p));
  if (usable.length && !usable.some((p) => p.id === providerId)) providerId = usable[0].id;

  const serverButtons = (usable.length ? usable : PROVIDERS).map((p) =>
    `<button data-provider="${p.id}" aria-pressed="${p.id === providerId}">${esc(p.name)}</button>`
  ).join('');

  document.getElementById('watch-toolbar').innerHTML = `
    <a class="btn" href="${mediaHref(media, 'info')}">${icon('info', 18)} Details</a>
    <button class="btn" id="list-btn">${icon(inList ? 'check' : 'plus', 18)} ${inList ? 'In your list' : 'Add to list'}</button>
    <button class="btn" id="prev-ep" ${current <= 1 ? 'disabled' : ''}>${icon('chevronLeft', 18)} Previous</button>
    <button class="btn" id="next-ep" ${current >= episodes.length ? 'disabled' : ''}>Next ${icon('chevronRight', 18)}</button>
    <div class="server-control" style="display:inline-flex;align-items:center;gap:6px">
      <span style="font-size:11.5px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.04em;display:inline-flex;align-items:center;gap:4px">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><rect width="20" height="8" x="2" y="2" rx="2" ry="2"/><rect width="20" height="8" x="2" y="14" rx="2" ry="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/></svg>
        Server:
      </span>
      <div class="audio-toggle" role="group" aria-label="Server">
        ${serverButtons}
      </div>
      <span style="font-size:10.5px;color:var(--text-muted)">If one doesn't work, try another</span>
    </div>
    <div class="audio-toggle" role="group" aria-label="Audio track">
      <button data-audio="sub" aria-pressed="${audio === 'sub'}">SUB</button>
      ${hasDubForEpisode ? `<button data-audio="dub" aria-pressed="${audio === 'dub'}">DUB</button>` : ''}
    </div>
    <span style="flex:1"></span>
    <button class="btn" id="auto-next" aria-pressed="true">${icon('next', 18)} Autoplay on</button>`;

  document.querySelectorAll('[data-provider]').forEach((b) => {
    b.addEventListener('click', async () => {
      providerId = b.dataset.provider;
      localStorage.setItem('deidrasm-provider', providerId);
      const targetProvider = PROVIDERS.find((p) => p.id === providerId);
      if (targetProvider?.needs === 'malid' && !malId) {
        malId = await resolveMalId(title(media));
      }
      if (targetProvider?.needs === 'tmdbid' && !tmdbId) {
        const hit = await resolveTmdbId([title(media), altTitle(media), media?.title?.native], media.format !== 'MOVIE');
        tmdbId = hit?.id ?? null;
      }
      document.querySelectorAll('[data-provider]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      paintPlayer();
      toast(`${activeProvider().name} source`);
    });
  });

  document.querySelectorAll('[data-audio]').forEach((b) => {
    b.addEventListener('click', () => {
      audio = b.dataset.audio;
      localStorage.setItem('deidrasm-audio', audio);
      document.querySelectorAll('[data-audio]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      paintPlayer();
      toast(audio === 'dub' ? 'Dubbed audio' : 'Subtitled');
    });
  });

  document.getElementById('prev-ep')?.addEventListener('click', () => go(current - 1));
  document.getElementById('next-ep')?.addEventListener('click', () => go(current + 1));
  document.getElementById('list-btn')?.addEventListener('click', (e) => {
    const now = watchlist().toggle(media.id);
    e.currentTarget.innerHTML = `${icon(now ? 'check' : 'plus', 18)} ${now ? 'In your list' : 'Add to list'}`;
    toast(now ? 'Added to your list' : 'Removed from your list');
  });

  let auto = true;
  document.getElementById('auto-next')?.addEventListener('click', (e) => {
    auto = !auto;
    e.currentTarget.setAttribute('aria-pressed', String(auto));
    e.currentTarget.innerHTML = `${icon('next', 18)} Autoplay ${auto ? 'on' : 'off'}`;
  });

  video.addEventListener('ended', () => { if (auto && current < episodes.length) go(current + 1); });
}

function go(ep) {
  if (ep < 1 || ep > episodes.length) return;
  current = ep;
  const newUrl = `/watch.html?id=${id}&ep=${ep}${providerId ? `&server=${providerId}` : ''}`;
  history.pushState(null, '', newUrl);
  paintMeta();
  paintPlayer();
  renderEpisodes();
  historyStore().add({
    id: media.id,
    ep: current,
    title: title(media),
    thumb: media.coverImage?.large || media.coverImage?.extraLarge || media.bannerImage || '',
    at: Date.now(),
  });
}

window.addEventListener('popstate', () => {
  const p = new URLSearchParams(location.search);
  const ep = episodeFrom(p.get('ep'));
  if (ep !== current) {
    current = ep;
    paintMeta();
    paintPlayer();
    renderEpisodes();
  }
});

function paintPlayer() {
  const shell = document.querySelector('.player-shell');
  const bar = document.querySelector('.player-bar');

  let embed = embedFor(current, audio);
  if (!embed) {
    const alt = PROVIDERS.find((p) => p.id !== providerId && embedFor(current, audio, p));
    if (alt) {
      providerId = alt.id;
      embed = embedFor(current, audio, alt);
    }
  }

  document.getElementById('poster-title').textContent = `${title(media)} · Episode ${current}`;
  shell.querySelector('iframe.player-frame')?.remove();

  /* mode 1: third-party embed player (no native controls) */
  if (embed) {
    video.pause();
    video.style.display = 'none';
    video.removeAttribute('src');
    poster.style.display = 'none';
    bar.style.display = 'none';

    const frame = document.createElement('iframe');
    frame.className = 'player-frame';
    frame.src = embed;
    frame.title = `${title(media)} episode ${current}`;
    frame.setAttribute('allowfullscreen', '');
    frame.setAttribute('allow', 'autoplay; fullscreen; encrypted-media; picture-in-picture');
    frame.setAttribute('referrerpolicy', 'origin');
    frame.setAttribute('frameborder', '0');
    /* Sandboxing: allow scripts & same-origin for video playback, but BLOCK popups,
       new tabs, top-level redirects, and modal ad dialogs */
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-presentation');
    shell.insertBefore(frame, shell.firstChild);
   const srcLine = document.getElementById('player-src');
    if (srcLine) srcLine.textContent = '';
    return;
  }

  /* mode 2: direct file */
  const src = streamFor(current);
  if (!src) {
    poster.style.display = '';
    poster.style.backgroundImage = `url('${media.bannerImage || media.coverImage?.extraLarge || ''}')`;
    const shown = title(media).replace(/[.\s]+$/, '');
    document.getElementById('poster-title').textContent = shown;
    document.getElementById('poster-note').textContent = `No stream available for “${shown}”`;
    document.getElementById('poster-hint').textContent =
      'This server has no stream for this episode — try switching to another server above.';

    const stack = poster.querySelector('.stack');
    if (!stack.querySelector('#retry-source')) {
      const retry = document.createElement('button');
      retry.id = 'retry-source';
      retry.className = 'btn';
      retry.style.marginTop = '4px';
      retry.textContent = 'Retry lookup';
      retry.addEventListener('click', () => {
        Object.keys(localStorage)
          .filter((k) => k.startsWith('deidrasm-tmdb:'))
          .forEach((k) => localStorage.removeItem(k));
        location.reload();
      });
      stack.appendChild(retry);
    }
    return;
  }
  poster.querySelector('#retry-source')?.remove();

  bar.style.display = '';
  video.style.display = 'block';
  poster.style.display = 'none';
  video.poster = media.bannerImage || media.coverImage?.extraLarge || '';
  shell.classList.add('show-controls');
  attachSource(src);
}

/* MP4/WebM play natively. HLS (.m3u8) only plays natively on Safari, so load
   hls.js from a CDN on demand — no build step, no dependency in the repo. */
function loadHls() {
  return new Promise((resolve) => {
    if (window.Hls) return resolve(window.Hls);
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.min.js';
    s.onload = () => resolve(window.Hls);
    s.onerror = () => resolve(null);
    document.head.appendChild(s);
  });
}

async function attachSource(src) {
  const isHls = /\.m3u8(\?|#|$)/i.test(src);
  if (!isHls) {
    video.src = src;
    return;
  }
  if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = src;
    return;
  }
  const Hls = await loadHls();
  if (Hls?.isSupported?.()) {
    const hls = new Hls({ enableWorker: true });
    hls.loadSource(src);
    hls.attachMedia(video);
    hls.on(Hls.Events.ERROR, (_e, data) => {
      if (data.fatal) toast(`Stream error: ${data.details}`);
    });
  } else {
    toast('This browser needs hls.js for .m3u8 streams.');
  }
}

async function boot() {
  if (!id) {
    document.getElementById('watch-title').textContent = 'No anime selected';
    return;
  }
  try {
    media = await api.media(id);
  } catch (err) {
    document.getElementById('watch-title').textContent = `Could not load: ${err.message}`;
    return;
  }
  if (!media) return;

  dubbedEpisodes = await checkEnglishDub(media.id);

  document.title = `Watch ${title(media)} · NarutoBox`;
  const streamEps = (media.streamingEpisodes || []).filter((e) => e?.thumbnail);
  const total = availableEpisodeCount(media, streamEps.length);
  const defaultThumb = media.bannerImage || media.coverImage?.large || media.coverImage?.extraLarge || '';
  episodes = Array.from({ length: total }, (_, i) => ({
    n: i + 1,
    thumb: streamEps[i]?.thumbnail || defaultThumb,
    label: streamEps[i]?.title || `Episode ${i + 1}`,
  }));

  current = episodes.length ? Math.min(current, episodes.length) : 1;

  /* resolve a MAL id when a provider needs one and AniList has none */
  malId = media.idMal || null;
  if (!malId && PROVIDERS.some((p) => p.needs === 'malid')) {
    malId = await resolveMalId(title(media));
  }

  /* resolve a TMDB id for providers that use one */
  tmdbId = null;
  if (PROVIDERS.some((p) => p.needs === 'tmdbid')) {
    const hit = await resolveTmdbId(
      [title(media), altTitle(media), media?.title?.native],
      media.format !== 'MOVIE'
    );
    tmdbId = hit?.id ?? null;
  }

  paintMeta();
  paintPlayer();
  renderEpisodes();

  historyStore().add({
    id: media.id,
    ep: current,
    title: title(media),
    thumb: media.coverImage?.large || media.coverImage?.extraLarge || media.bannerImage || '',
    at: Date.now(),
  });
}

/* player controls */
video?.addEventListener('error', () => {
  const code = video.error?.code;
  if (!video.currentSrc) return;
  toast(code === 4
    ? 'That URL would not play. Check it is a direct .mp4/.webm/.m3u8 link.'
    : `Video error ${code ?? ''} — source unavailable.`);
  poster.style.display = '';
  document.getElementById('poster-note').textContent = 'That source failed to load. Check the URL in assets/js/config.js.';
  document.getElementById('poster-title').textContent = `${title(media)} · Episode ${current}`;
});
pp?.addEventListener('click', () => {
  if (video.paused) video.play().catch(() => toast('No playable source configured'));
  else video.pause();
});
video?.addEventListener('play', () => { pp.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg>'; });
video?.addEventListener('pause', () => { pp.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>'; });
video?.addEventListener('timeupdate', () => {
  const pct = video.duration ? (video.currentTime / video.duration) * 100 : 0;
  fill.style.width = `${pct}%`;
  timeEl.textContent = `${fmt(video.currentTime)} / ${fmt(video.duration)}`;
});
document.getElementById('track')?.addEventListener('click', (e) => {
  const rect = e.currentTarget.getBoundingClientRect();
  if (video.duration) video.currentTime = ((e.clientX - rect.left) / rect.width) * video.duration;
});
document.getElementById('mute')?.addEventListener('click', () => { video.muted = !video.muted; });
document.getElementById('fs')?.addEventListener('click', () => {
  const shell = document.getElementById('player');
  if (document.fullscreenElement) document.exitFullscreen();
  else shell.requestFullscreen?.();
});
document.getElementById('big-play')?.addEventListener('click', () => {
  if (streamFor(current)) video.play().catch(() => {});
  else toast('Add STREAM_URL in assets/js/config.js to play video here.');
});

boot();
