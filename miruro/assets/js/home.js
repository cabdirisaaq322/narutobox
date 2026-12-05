/* Home page: hero carousel, genre strip, airing/popular/top-rated grid, side panels. */
import {
  api, GENRES, title, plainText, formatLabel, episodeCount, durationLabel, scoreLabel,
  mediaHref, countdown, statusLabel,
} from './api.js';
import { icon, playIcon, cardHTML, sideRowHTML, skeletonCards, mountChrome, esc, toast } from './ui.js';
import { mountSchedulePanel } from './schedule-widget.js';

mountChrome({ active: 'home.html' });

const shareBar = document.querySelector('.share-bar');

async function copyPageUrl() {
  const url = window.location.href;
  let copied = false;
  let error;

  if (navigator.clipboard?.writeText && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(url);
      copied = true;
    } catch (err) {
      error = err;
    }
  }

  if (!copied) {
    const field = document.createElement('textarea');
    field.value = url;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    try {
      copied = document.execCommand('copy');
    } catch (err) {
      error = err;
    } finally {
      field.remove();
    }
  }

  if (copied) toast('Copied!');
  else toast(`Could not copy link: ${error?.message || 'clipboard access is unavailable'}`);
}

function openSharePopup(network) {
  const url = encodeURIComponent(window.location.href);
  const titleText = encodeURIComponent(document.title);
  const destinations = {
    x: `https://twitter.com/intent/tweet?url=${url}&text=${titleText}`,
    whatsapp: `https://api.whatsapp.com/send?text=${titleText}%20${url}`,
    messenger: `https://www.facebook.com/sharer/sharer.php?u=${url}&quote=${titleText}`,
    reddit: `https://www.reddit.com/submit?url=${url}&title=${titleText}`,
    telegram: `https://t.me/share/url?url=${url}&text=${titleText}`,
  };
  const destination = destinations[network];
  if (!destination) return;

  const width = 600;
  const height = 500;
  const left = Math.max(0, Math.round((window.screenX || 0) + ((window.outerWidth || width) - width) / 2));
  const top = Math.max(0, Math.round((window.screenY || 0) + ((window.outerHeight || height) - height) / 2));
  window.open(destination, '_blank', `popup=yes,width=${width},height=${height},left=${left},top=${top},noopener,noreferrer`);
}

shareBar?.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-share]');
  if (!button || !shareBar.contains(button)) return;

  if (button.dataset.share === 'native') {
    if (navigator.share) {
      try {
        await navigator.share({ title: document.title, url: window.location.href });
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }
    await copyPageUrl();
    return;
  }

  openSharePopup(button.dataset.share);
});

const state = { tab: 'AIRING', page: 1, cache: new Map(), hero: 0, slides: [], timer: null };

/* ------------------------------------------------------------------- hero */

async function initHero() {
  const host = document.getElementById('hero');
  const slidesHost = document.getElementById('hero-slides');
  if (!host) return;

  let items = [];
  try {
    items = await api.trending(9);
  } catch (err) {
    host.innerHTML = `<div class="error-box">${icon('info')}<span>Could not reach AniList: ${esc(err.message)}</span></div>`;
    return;
  }
  state.slides = items;
  slidesHost.innerHTML = items.map((m, i) => `
    <div class="hero-slide ${i === 0 ? 'active' : ''}" style="--bg:url('${m.bannerImage || m.coverImage?.extraLarge || ''}')">
      <div class="bg" style="background-image:url('${m.bannerImage || m.coverImage?.extraLarge || ''}')"></div>
      <div class="scrim"></div>
    </div>`).join('');

  document.getElementById('hero-dots').innerHTML = items.map((_, i) =>
    `<button data-dot="${i}" aria-current="${i === 0}" aria-label="Slide ${i + 1}"></button>`).join('');

  const paint = (index) => {
    state.hero = (index + items.length) % items.length;
    const m = items[state.hero];
    document.querySelectorAll('.hero-slide').forEach((el, i) => el.classList.toggle('active', i === state.hero));

    const next = m.nextAiringEpisode;
    const badgeText = next
      ? `EP ${next.episode} ${countdown(next.timeUntilAiring)}`
      : m.episodes
        ? `${m.episodes} EPISODES`
        : statusLabel(m.status);

    host.querySelector('.hero-badge').innerHTML = `<span class="dot"></span>${esc(badgeText)}`;
    host.querySelector('.hero-counter').textContent = `${state.hero + 1} / ${items.length}`;

    const meta = [
      formatLabel(m.format),
      m.episodes ? `${icon('list', 12)}${m.episodes}` : '',
      m.averageScore ? `${icon('star', 12)}${m.averageScore}` : '',
      m.duration ? `${icon('clock', 12)}${m.duration} mins` : '',
    ].filter(Boolean);
    host.querySelector('.hero-meta').innerHTML = meta.map((x) => `<span class="tag">${x}</span>`).join('');

    const titleEl = host.querySelector('.hero-title');
    titleEl.innerHTML = `<a href="${mediaHref(m, 'watch')}">${esc(title(m))}</a>`;
    host.querySelector('.hero-desc').textContent = plainText(m.description).slice(0, 300);

    host.querySelector('.hero-actions').innerHTML = `
      <a class="hero-cta" href="${mediaHref(m, 'info')}"><span class="glyph">${icon('info', 15)}</span><span class="label">Details</span></a>
      <a class="hero-cta primary" href="${mediaHref(m, 'watch')}"><span class="glyph">${playIcon(14)}</span><span class="label">Watch now</span></a>`;

    document.querySelectorAll('[data-dot]').forEach((d, i) => d.setAttribute('aria-current', String(i === state.hero)));
  };

  paint(0);
  document.querySelector('[data-hero="prev"]').addEventListener('click', () => paint(state.hero - 1));
  document.querySelector('[data-hero="next"]').addEventListener('click', () => paint(state.hero + 1));
  document.getElementById('hero-dots').addEventListener('click', (e) => {
    const b = e.target.closest('[data-dot]');
    if (b) paint(Number(b.dataset.dot));
  });

  const start = () => {
    clearInterval(state.timer);
    state.timer = setInterval(() => paint(state.hero + 1), 9000);
  };
  start();
  host.addEventListener('mouseenter', () => clearInterval(state.timer));
  host.addEventListener('mouseleave', start);
}

/* ------------------------------------------------------------- genre strip */

function initGenres() {
  const host = document.getElementById('genre-strip');
  if (!host) return;
  host.innerHTML = `
    <button class="arrow" data-scroll="-1" aria-label="Scroll genres left">${icon('chevronLeft', 14)}</button>
    <div class="scroll no-scrollbar" id="genre-scroll">
      ${GENRES.map((g) => `<a class="chip" href="/search.html?genre=${encodeURIComponent(g)}">${esc(g)}</a>`).join('')}
    </div>
    <button class="arrow" data-scroll="1" aria-label="Scroll genres right">${icon('chevronRight', 14)}</button>`;

  host.querySelectorAll('[data-scroll]').forEach((b) => {
    b.addEventListener('click', () => {
      const el = document.getElementById('genre-scroll');
      el.scrollBy({ left: Number(b.dataset.scroll) * 520, behavior: 'smooth' });
    });
  });
}

/* ---------------------------------------------------------------- the grid */

async function loadGrid() {
  const grid = document.getElementById('grid');
  const pager = document.getElementById('pager');
  const sortMap = { AIRING: 'TRENDING_DESC', POPULAR: 'POPULARITY_DESC', 'TOP RATED': 'SCORE_DESC' };
  const key = `${state.tab}:${state.page}`;

  grid.innerHTML = skeletonCards(10);
  try {
    let payload = state.cache.get(key);
    if (!payload) {
      payload = await api.list({
        page: state.page,
        perPage: 20,
        sort: sortMap[state.tab],
        status: state.tab === 'AIRING' ? 'RELEASING' : undefined,
      });
      state.cache.set(key, payload);
    }
    if (!payload.media.length) {
      grid.innerHTML = `<div class="empty" style="grid-column:1/-1">Nothing here yet.</div>`;
    } else {
      grid.innerHTML = payload.media.map(cardHTML).join('');
    }
    pager.innerHTML = `
      <button data-page="-1" ${payload.info.currentPage <= 1 ? 'disabled' : ''} aria-label="Previous page">${icon('chevronLeft', 16)}</button>
      <span class="count" title="Page ${payload.info.currentPage} of ${payload.info.lastPage || 1}">${payload.info.currentPage}</span>
      <button data-page="1" ${payload.info.hasNextPage ? '' : 'disabled'} aria-label="Next page">${icon('chevronRight', 16)}</button>`;
  } catch (err) {
    grid.innerHTML = `<div class="error-box" style="grid-column:1/-1">${icon('info')}<span>${esc(err.message)}</span></div>`;
  }
}

function initTabs() {
  document.querySelectorAll('[data-tab]').forEach((b) => {
    b.addEventListener('click', () => {
      if (b.dataset.tab === state.tab) return;
      state.tab = b.dataset.tab;
      state.page = 1;
      document.querySelectorAll('[data-tab]').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
      loadGrid();
    });
  });
  document.getElementById('pager').addEventListener('click', (e) => {
    const b = e.target.closest('[data-page]');
    if (!b || b.disabled) return;
    state.page = Math.max(1, state.page + Number(b.dataset.page));
    loadGrid();
  });
}

/* ------------------------------------------------------------- side panels */

async function initTopAiring() {
  const host = document.getElementById('top-airing');
  if (!host) return;
  try {
    const list = (await api.list({ perPage: 12, sort: 'TRENDING_DESC', status: 'RELEASING' })).media.slice(0, 10);
    host.innerHTML = `
      <div class="panel-head">
        <h2 class="panel-title">${icon('chevronRight', 14)} Top airing</h2>
        <a class="more" href="/search.html?status=RELEASING&sort=TRENDING_DESC">View all</a>
      </div>
      <div class="sidelist" id="top-airing-list">
        ${list.map((m, i) => sideRowHTML(m, i + 1).replace('class="side-row"', `class="side-row ${i >= 5 ? 'is-expanded' : ''}"`)).join('')}
      </div>
      <button class="expand-btn" data-expand="top-airing-list" aria-expanded="false" aria-label="Show more">${icon('chevronDown', 16)}</button>`;
  } catch (err) {
    host.innerHTML = `<div class="error-box">${icon('info')}<span>${esc(err.message)}</span></div>`;
  }
}

async function initUpcoming() {
  const host = document.getElementById('upcoming');
  if (!host) return;
  try {
    const list = (await api.list({ perPage: 10, sort: 'POPULARITY_DESC', status: 'NOT_YET_RELEASED' })).media.slice(0, 9);
    host.innerHTML = `
      <div class="panel-head">
        <h2 class="panel-title">${icon('chevronRight', 14)} Upcoming</h2>
        <a class="more" href="/search.html?status=NOT_YET_RELEASED&sort=POPULARITY_DESC">View all</a>
      </div>
      <div class="sidelist" id="upcoming-list">
        ${list.map((m, i) => sideRowHTML(m, 0).replace('class="side-row"', `class="side-row ${i >= 5 ? 'is-expanded' : ''}"`)).join('')}
      </div>
      <button class="expand-btn" data-expand="upcoming-list" aria-expanded="false" aria-label="Show more">${icon('chevronDown', 16)}</button>`;
  } catch (err) {
    host.innerHTML = `<div class="error-box">${icon('info')}<span>${esc(err.message)}</span></div>`;
  }
}

function initExpanders() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-expand]');
    if (!btn) return;
    const list = document.getElementById(btn.dataset.expand);
    const open = list.classList.toggle('expanded');
    btn.setAttribute('aria-expanded', String(open));
  });
}

/* ------------------------------------------------------------ bottom rows */

async function initBottomRows() {
  const finished = document.getElementById('row-finished');
  const movies = document.getElementById('row-movies');
  if (!finished || !movies) return;

  const paint = (host, list) => {
    host.innerHTML = list.map(cardHTML).join('');
  };
  const wire = (section) => {
    const scroller = section.querySelector('.hscroll');
    section.querySelectorAll('[data-dir]').forEach((b) =>
      b.addEventListener('click', () => scroller.scrollBy({ left: Number(b.dataset.dir) * 420, behavior: 'smooth' })));
  };

  try {
    const [fin, mov] = await Promise.all([
      api.list({ perPage: 14, sort: 'POPULARITY_DESC', status: 'FINISHED' }),
      api.list({ perPage: 14, sort: 'SCORE_DESC', format: 'MOVIE' }),
    ]);
    paint(finished, fin.media);
    paint(movies, mov.media);
  } catch {
    /* non critical */
  }
  document.querySelectorAll('.card-row').forEach(wire);
}

/* ------------------------------------------------------------------- boot */

initGenres();
initTabs();
initExpanders();
loadGrid();
initHero();
initTopAiring();
initUpcoming();
initBottomRows();
mountSchedulePanel(document.getElementById('schedule'));
