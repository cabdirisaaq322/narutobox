/* Anime detail page. */
import {
  api, title, altTitle, plainText, formatLabel, statusLabel, seasonLabel, episodeCount, availableEpisodeCount,
  durationLabel, scoreLabel, mediaHref, officialLinks, malMedia,
} from './api.js';
import { cardHTML, mountChrome, esc, icon, playIcon, watchlist, toast } from './ui.js';

mountChrome({ active: 'info.html' });

const id = Number(new URLSearchParams(location.search).get('id'));
const heroHost = document.getElementById('info-hero');
const main = document.getElementById('info-main');
const side = document.getElementById('info-side');

const fmtDate = (d) => (d?.year ? [d.year, d.month, d.day].filter(Boolean).join('-') : '');

async function boot() {
  if (!id) {
    main.innerHTML = `<div class="empty">No anime selected. <a href="/home.html" style="color:#b5a8ff">Go home</a></div>`;
    heroHost.remove();
    return;
  }

  let m;
  try {
    m = await api.media(id);
  } catch (err) {
    heroHost.remove();
    main.innerHTML = `<div class="error-box">${icon('info')}<span>${esc(err.message)}</span></div>`;
    return;
  }
  if (!m) {
    heroHost.remove();
    main.innerHTML = `<div class="empty">That anime could not be found.</div>`;
    return;
  }

  document.title = `${title(m)} · NarutoBox`;
  const eps = episodeCount(m);
  const inList = watchlist().has(m.id);
  const desc = plainText(m.description);

  /* ------------------------------------------------------------ hero */
  heroHost.innerHTML = `
    <div class="banner" style="background-image:url('${m.bannerImage || m.coverImage?.extraLarge || ''}')"></div>
    <div class="scrim"></div>
    <div class="inner">
      <img class="info-cover" src="${m.coverImage?.extraLarge || ''}" alt="${esc(title(m))} cover">
      <div class="info-body">
        <h1 class="info-title">${esc(title(m))}</h1>
        ${altTitle(m) ? `<p class="info-alt">${esc(altTitle(m))}</p>` : ''}
        <div class="info-meta">
          ${m.format ? `<span class="chip" style="height:26px;padding:0 12px;font-size:11.5px">${formatLabel(m.format)}</span>` : ''}
          ${m.status ? `<span class="chip" style="height:26px;padding:0 12px;font-size:11.5px">${statusLabel(m.status)}</span>` : ''}
          ${seasonLabel(m.season, m.seasonYear) ? `<span class="chip" style="height:26px;padding:0 12px;font-size:11.5px">${seasonLabel(m.season, m.seasonYear)}</span>` : ''}
          ${eps ? `<span class="chip" style="height:26px;padding:0 12px;font-size:11.5px">${eps} episodes</span>` : ''}
          ${m.duration ? `<span class="chip" style="height:26px;padding:0 12px;font-size:11.5px">${m.duration} mins</span>` : ''}
        </div>
        <div class="info-actions">
          <a class="btn btn-primary" href="/watch.html?id=${m.id}&ep=1">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg> Watch now
          </a>
          <button class="btn" id="list-btn">${icon(inList ? 'check' : 'plus', 18)} <span>${inList ? 'In your list' : 'Add to list'}</span></button>

          <div class="score-box">
            <b>${scoreLabel(m)}</b><span>score<br>${m.popularity ? `${m.popularity.toLocaleString()} users` : 'AniList'}</span>
          </div>
          ${m.idMal ? `
          <a class="score-box mal-score" href="https://myanimelist.net/anime/${m.idMal}" target="_blank" rel="noopener">
            <b id="mal-score">…</b><span id="mal-score-label">MAL score<br>Loading</span>
          </a>` : ''}
        </div>
        ${desc ? `<p class="info-desc" id="desc">${esc(desc)}</p><button class="btn btn-ghost" id="more-desc" style="align-self:flex-start;height:28px;font-size:12px">Read more</button>` : ''}
      </div>
    </div>`;

  if (m.idMal) {
    const malScore = heroHost.querySelector('#mal-score');
    const malScoreLabel = heroHost.querySelector('#mal-score-label');
    const malScoreLink = heroHost.querySelector('.mal-score');
    malMedia(m.idMal).then((mal) => {
      malScore.textContent = mal.mean == null ? '—' : Number(mal.mean).toFixed(2);
      malScoreLabel.innerHTML = mal.mean == null ? 'MyAnimeList<br>No score yet' : 'MyAnimeList<br>score';
    }).catch((err) => {
      malScore.textContent = 'N/A';
      malScoreLabel.innerHTML = 'MyAnimeList<br>unavailable';
      malScoreLink.title = `Could not load MyAnimeList score: ${err.message}`;
    });
  }

  document.getElementById('more-desc')?.addEventListener('click', (e) => {
    const d = document.getElementById('desc');
    const open = d.classList.toggle('expanded');
    e.currentTarget.textContent = open ? 'Show less' : 'Read more';
  });

  document.getElementById('list-btn')?.addEventListener('click', (e) => {
    const now = watchlist().toggle(m.id);
    e.currentTarget.innerHTML = `${icon(now ? 'check' : 'plus', 18)} <span>${now ? 'In your list' : 'Add to list'}</span>`;
    toast(now ? 'Added to your list' : 'Removed from your list');
  });

  /* -------------------------------------------------------- episodes */
  const streamEps = (m.streamingEpisodes || []).filter((e) => e?.thumbnail);
  const epTotal = availableEpisodeCount(m, streamEps.length);
  const epTitle = (n) => {
    const se = streamEps.find((e) => Number(e.episode) === n);
    return (se?.title || `Episode ${n}`);
  };
  const epDub = (n) => {
    const se = streamEps.find((e) => Number(e.episode) === n);
    const t = (se?.title || '').toLowerCase();
    return t.includes('dub') ? 'DUB' : '';
  };
  const episodeSection = `
    <section class="panel" style="padding:16px">
      <h2 class="section-title">Episodes <span style="font-weight:500;letter-spacing:0;text-transform:none;color:var(--text-muted);font-size:11.5px">${epTotal} available</span></h2>
      ${epTotal ? `<div class="episodes-grid">
        ${Array.from({ length: Math.min(epTotal, 200) }, (_, i) => {
          const n = i + 1;
          const dub = epDub(n);
          return `<a class="ep-cell" href="/watch.html?id=${m.id}&ep=${n}" title="${esc(epTitle(n))}">${n}${dub ? `<span style="display:block;font-size:9px;color:#ff4500">${dub}</span>` : ''}</a>`;
        }).join('')}
      </div>` : '<div class="empty">No released episodes yet.</div>'}
      <div style="display:flex;gap:10px;overflow-x:auto;margin-top:14px" class="no-scrollbar">
        ${(streamEps.length ? streamEps.slice(0, 12) : Array.from({ length: Math.min(epTotal, 12) }, (_, i) => ({
          thumbnail: m.bannerImage || m.coverImage?.large || m.coverImage?.extraLarge || '',
          title: epTitle(i + 1),
        }))).map((e, i) => `
          <a href="/watch.html?id=${m.id}&ep=${i + 1}" style="width:150px;flex:none">
            <img src="${e.thumbnail || m.coverImage?.large || ''}" alt="" style="width:150px;height:84px;object-fit:cover;border-radius:6px;background:#5555551a">
            <div style="font-size:11.5px;margin-top:6px;color:var(--text-muted)">${esc(e.title || `Episode ${i + 1}`)}</div>
          </a>`).join('')}
      </div>
    </section>`;

  /* ------------------------------------------------------ characters */
  const chars = (m.characters?.edges || []).filter((c) => c.node?.image?.large).slice(0, 12);
  const charSection = chars.length ? `
    <section class="panel" style="padding:16px">
      <h2 class="section-title">Characters &amp; voice actors</h2>
      <div class="characters no-scrollbar">
        ${chars.map((c) => `
          <div class="character">
            <img src="${c.node.image.large}" alt="">
            <div class="n">${esc(c.node.name.full)}</div>
            <div class="r">${esc(c.role || '')}</div>
          </div>`).join('')}
      </div>
    </section>` : '';

  /* ------------------------------------------------- recommendations */
  const recs = (m.recommendations?.nodes || []).map((r) => r.mediaRecommendation).filter(Boolean);
  const recSection = recs.length ? `
    <section>
      <h2 class="section-title">${icon('sparkles', 14)} Recommendations</h2>
      <div class="grid">${recs.slice(0, 10).map(cardHTML).join('')}</div>
    </section>` : '';

  /* --------------------------------------------------------- relations */
  const rels = (m.relations?.edges || []).filter((r) => r.node?.type === 'ANIME');
  const relSection = rels.length ? `
    <section>
      <h2 class="section-title">${icon('list', 14)} Related</h2>
      <div class="grid">${rels.slice(0, 10).map((r) => cardHTML({ ...r.node, averageScore: r.node.averageScore })).join('')}</div>
    </section>` : '';

  main.innerHTML = episodeSection + charSection + recSection + relSection;

  /* ------------------------------------------------------------- aside */
  const facts = [
    ['Format', formatLabel(m.format)],
    ['Episodes', eps || '—'],
    ['Episode length', m.duration ? `${m.duration} min` : '—'],
    ['Status', statusLabel(m.status)],
    ['Season', seasonLabel(m.season, m.seasonYear) || '—'],
    ['Start date', fmtDate(m.startDate) || '—'],
    ['Studio', (m.studios?.nodes || []).map((s) => s.name).join(', ') || '—'],
    ['Source', (m.source || '—').replace(/_/g, ' ')],
    ['Country', m.countryOfOrigin || '—'],
    ['Popularity', m.popularity ? m.popularity.toLocaleString() : '—'],
    ['Favourites', m.favourites ? m.favourites.toLocaleString() : '—'],
    ['Mean score', m.meanScore || '—'],
  ];

   side.innerHTML = `
    <section class="panel" style="padding:16px">
      <h2 class="section-title">Information</h2>
      <dl class="fact-grid" style="grid-template-columns:1fr 1fr">
        ${facts.map(([k, v]) => `<div class="fact"><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}
      </dl>
    </section>
    <section class="panel" style="padding:16px">
      <h2 class="section-title">Genres</h2>
      <div style="display:flex;flex-wrap:wrap;gap:6px">
        ${(m.genres || []).map((g) => `<a class="chip" style="height:28px;padding:0 12px;font-size:11.5px" href="/search.html?genre=${encodeURIComponent(g)}">${esc(g)}</a>`).join('')}
      </div>
    </section>
    <section class="panel" style="padding:16px">
      <h2 class="section-title">Links</h2>
      <a class="btn" style="width:100%;justify-content:flex-start" href="https://anilist.co/anime/${m.id}" target="_blank" rel="noopener">${icon('sparkles', 18)} View on AniList</a>
    </section>`;
}

boot();
