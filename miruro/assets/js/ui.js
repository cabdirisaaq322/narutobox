/* Shared chrome: icons, navbar, drawer, footer, cards, side rows, toasts. */
import {
  title, formatLabel, episodeCount, scoreLabel, mediaHref, statusLabel,
} from './api.js';

/* ------------------------------------------------------------------ icons */

const P = {
  menu: 'M3 6h18M3 12h18M3 18h18',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM20 20l-3.2-3.2',
  shuffle: 'M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  chevronLeft: 'm15 18-6-6 6-6',
  chevronRight: 'm9 18 6-6-6-6',
  chevronDown: 'm6 9 6 6 6-6',
  chevronUp: 'm18 15-6-6-6 6',
  play: 'M6 4l14 8-14 8z',
  pause: 'M7 5h3v14H7zM14 5h3v14h-3z',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 11v5M12 8h.01',
  star: 'm12 3 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5L3.6 9.8l6.5-.9z',
  calendar: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3 2',
  tv: 'M3 7h18v12H3zM8 3l4 4 4-4',
  film: 'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4',
  home: 'm3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  flame: 'M12 3c1.5 3 4 4 4 7a4 4 0 0 1-8 0c0-1 .5-2 1-3-2 1-3 3-3 5a6 6 0 1 0 12 0c0-4-3-6-6-9Z',
  history: 'M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 8v5l3 2',
  bell: 'M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
  close: 'M18 6 6 18M6 6l12 12',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  arrowUp: 'M12 19V5M5 12l7-7 7 7',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  heart: 'M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 1 0-7.1 7.1L12 21l8.8-8.3a5 5 0 0 0 0-7.1Z',
  bookmark: 'M6 3h12v18l-6-4-6 4z',
  reddit: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z',
  discord: 'M8 6c-2 1-3 3-3 6s1 5 3 6l1-2M16 6c2 1 3 3 3 6s-1 5-3 6l-1-2M9 12h6',
  github: 'M9 19c-4 1.5-4-2.5-6-3m12 5v-3.9a3.4 3.4 0 0 0-1-2.6c3-.3 6-1.5 6-6.4A5 5 0 0 0 18.6 4 4.6 4.6 0 0 0 18.5.6S17.4.2 15 1.8a13 13 0 0 0-6 0C6.6.2 5.5.6 5.5.6A4.6 4.6 0 0 0 5.4 4 5 5 0 0 0 4 8.1c0 4.9 3 6.1 6 6.4a3.4 3.4 0 0 0-1 2.6V21',
  sparkles: 'M12 3l1.9 4.6L18.5 9.5 13.9 11.4 12 16l-1.9-4.6L5.5 9.5l4.6-1.9zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z',
  check: 'm4 12 5 5L20 6',
  plus: 'M12 5v14M5 12h14',
  volume: 'M11 5 6 9H3v6h3l5 4zM16 9a4 4 0 0 1 0 6',
  mute: 'M11 5 6 9H3v6h3l5 4zM17 9l4 6M21 9l-4 6',
  fullscreen: 'M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5',
  next: 'M5 4l10 8-10 8zM19 5v14',
  prev: 'M19 4 9 12l10 8zM5 5v14',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 2.6 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 9.5 4.9a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21.4 11a2 2 0 1 1 0 4Z',
};

export function icon(name, size = 20, extra = '') {
  const d = P[name] || P.info;
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}><path d="${d}"/></svg>`;
}

export function playIcon(size = 18) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>`;
}

/* -------------------------------------------------------------- small dom */

export const h = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
};

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ------------------------------------------------------------------ toast */

export function toast(message) {
  let host = document.querySelector('.toasts');
  if (!host) {
    host = document.createElement('div');
    host.className = 'toasts';
    document.body.appendChild(host);
  }
  const node = h(`<div class="toast">${icon('check', 16)}<span>${esc(message)}</span></div>`);
  host.appendChild(node);
  setTimeout(() => node.remove(), 3200);
}

/* --------------------------------------------------------------- cards */

export function cardHTML(m) {
  const eps = episodeCount(m);
  const color = m?.coverImage?.color || '#ffffff';
  const posterImg = m?.coverImage?.extraLarge || m?.coverImage?.large || m?.coverImage?.medium || m?.bannerImage || '';
  const ongoing = m.status === 'RELEASING';
  const fmt = formatLabel(m.format);
  return `<article class="card">
    <a class="poster" href="${mediaHref(m, 'watch')}" style="--card-glow:${color}66" title="Watch ${esc(title(m))}">
      <img loading="lazy" decoding="async" src="${posterImg}" alt="${esc(title(m))}">
      <span class="poster-badges">
        <span class="p-badge">${ongoing ? '<i class="dot"></i>' : ''}${eps ? `EP ${eps}` : esc(fmt)}</span>
        ${m.averageScore ? `<span class="p-badge score">${icon('star', 10)}${m.averageScore}%</span>` : ''}
      </span>
      <span class="play"><span>${playIcon(18)}</span></span>
      <span class="caption">${esc(title(m))}</span>
    </a>
    <div class="card-meta">
      <span class="m">${fmt}</span>
      ${m.seasonYear ? `<span class="m">${m.seasonYear}</span>` : ''}
      ${eps ? `<span class="m">${icon('list', 11)}${eps}</span>` : ''}
      ${m.averageScore ? `<span class="m">${icon('star', 11)}${m.averageScore}</span>` : ''}
      <a class="m info-link" href="${mediaHref(m, 'info')}" title="Anime details" style="margin-left:auto;display:inline-flex;align-items:center">${icon('info', 12)}</a>
    </div>
  </article>`;
}

export function sideRowHTML(m, rank) {
  const eps = episodeCount(m);
  const ongoing = m.status === 'RELEASING';
  const posterImg = m?.coverImage?.large || m?.coverImage?.extraLarge || m?.coverImage?.medium || '';
  return `<a class="side-row" href="${mediaHref(m, 'watch')}" title="Watch ${esc(title(m))}">
    ${rank ? `<span class="rank">${rank}</span>` : ''}
    <img class="thumb" loading="lazy" decoding="async" src="${posterImg}" alt="">
    <span class="info">
      <span class="name">${ongoing ? '<i class="dot"></i>' : ''}${esc(title(m))}</span>
      <span class="sub">
        <span class="m">${formatLabel(m.format)}</span>
        ${m.seasonYear ? `<span class="m">${m.seasonYear}</span>` : ''}
        ${eps ? `<span class="m">${icon('list', 11)}${eps}</span>` : ''}
        ${m.averageScore ? `<span class="m">${icon('star', 11)}${m.averageScore}</span>` : ''}
      </span>
    </span>
  </a>`;
}

export function skeletonCards(n = 10) {
  return Array.from({ length: n }, () => `
    <div class="card"><div class="poster skeleton" style="aspect-ratio:230/320"></div>
    <div class="skeleton" style="height:10px;width:70%;margin-top:8px;border-radius:4px"></div></div>`).join('');
}

/* ------------------------------------------------------------------ chrome */

const NAV_LINKS = [
  ['home.html', 'Home', 'home'],
  ['browse.html', 'Browse', 'flame'],
  ['search.html', 'Search', 'search'],
  ['schedule.html', 'Schedule', 'calendar'],
];

const DRAWER_LINKS = [
  ['home.html', 'Home', 'home'],
  ['browse.html', 'Trending', 'flame'],
  ['schedule.html', 'Schedule', 'calendar'],
  ['search.html', 'Search', 'search'],
  ['history.html', 'Watch history', 'history'],
  ['bookmarks.html', 'Bookmarks', 'bookmark'],
];

export function mountChrome({ active = '' } = {}) {
  /* theme */
  const savedTheme = localStorage.getItem('deidrasm-theme');
  if (savedTheme) document.documentElement.dataset.theme = savedTheme;

  const navHost = document.getElementById('site-nav');
  if (navHost) {
    navHost.innerHTML = `
      <header class="navbar">
        <div class="navbar-inner">
          <button class="icon-btn" id="menu-btn" aria-label="Open menu">${icon('menu')}</button>
          <a class="brand" href="/home.html" aria-label="NarutoBox home">
            <span class="brand-mark">Naruto<span class="brand-accent">Box</span></span>
          </a>
          <form class="nav-search" id="nav-search" role="search">
            ${icon('search')}
            <input id="nav-q" type="search" placeholder="Search Anime" autocomplete="off" aria-label="Search anime">
            <kbd class="kbd">${navigator.platform.includes('Mac') ? '⌘' : 'Ctrl'} K</kbd>
            <span class="divider"></span>
            <button class="icon-btn" type="submit" aria-label="Search">${icon('search')}</button>
            <button class="icon-btn" type="button" id="random-btn" aria-label="Random anime">${icon('shuffle')}</button>
          </form>
          </div>
        </div>
      </header>

      <div class="drawer-backdrop" id="drawer-backdrop"></div>
      <aside class="drawer" id="drawer" aria-hidden="true">
        <div class="drawer-head">
          <span class="brand-mark">Naruto<span class="brand-accent">Box</span></span>
          <button class="icon-btn" id="drawer-close" aria-label="Close menu">${icon('close')}</button>
        </div>
        ${DRAWER_LINKS.map(([href, label, ic]) =>
          `<a class="drawer-link ${active === href ? 'active' : ''}" href="/${href}">${icon(ic)}<span>${label}</span></a>`).join('')}
        <div class="divider"></div>
        <span class="drawer-label">Quick links</span>
        ${NAV_LINKS.map(([href, label]) => `<a class="drawer-link" href="/${href}">${icon('chevronRight')}<span>${label}</span></a>`).join('')}
        <div class="divider"></div>
        <a class="drawer-link" href="https://anilist.co" target="_blank" rel="noopener">${icon('sparkles')}<span>Data by AniList</span></a>
      </aside>`;
  }

  const footHost = document.getElementById('site-footer');
  if (footHost) {
    footHost.innerHTML = `
      <footer class="site-footer">
        <div class="footer-left">
          <span class="footer-mark">Naruto<span>Box</span></span>
        </div>
        <div class="footer-links">
          <div>
            <a href="/browse.html">Trending</a>
            <a href="/search.html">Search</a>
            <a href="/schedule.html">Schedule</a>
            <a href="/home.html">Home</a>
          </div>
        </div>
        <div class="footer-bottom">
          <span>© ${new Date().getFullYear()} · v1.0.0</span>
          <div class="footer-badges">
            <span>${icon('moon', 14)}</span>
            <span>${icon('user', 14)}</span>
            <span>${icon('discord', 14)}</span>
            <span>${icon('sparkles', 14)}</span>
          </div>
        </div>
      </footer>`;
  }

  if (!document.querySelector('.floaties')) {
    document.body.insertAdjacentHTML('beforeend', `
      <div class="floaties">
        <button id="theme-btn" aria-label="Toggle theme">${icon('moon', 15)}</button>
        <button id="top-btn" aria-label="Back to top">${icon('arrowUp', 15)}</button>
      </div>`);
  }

  /* drawer */
  const drawer = document.getElementById('drawer');
  const backdrop = document.getElementById('drawer-backdrop');
  const openDrawer = (open) => {
    drawer?.classList.toggle('open', open);
    backdrop?.classList.toggle('open', open);
    drawer?.setAttribute('aria-hidden', String(!open));
    document.body.style.overflow = open ? 'hidden' : '';
  };
  document.getElementById('menu-btn')?.addEventListener('click', () => openDrawer(true));
  document.getElementById('drawer-close')?.addEventListener('click', () => openDrawer(false));
  backdrop?.addEventListener('click', () => openDrawer(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') openDrawer(false); });

  /* search */
  const form = document.getElementById('nav-search');
  const input = document.getElementById('nav-q');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (q) location.href = `/search.html?q=${encodeURIComponent(q)}`;
    else location.href = '/search.html';
  });
  document.getElementById('random-btn')?.addEventListener('click', async () => {
    const page = 1 + Math.floor(Math.random() * 40);
    location.href = `/search.html?sort=POPULARITY_DESC&page=${page}`;
  });
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      input?.focus();
      input?.select();
    }
  });



  /* theme + top */
  const themeBtn = document.getElementById('theme-btn');
  const paintThemeIcon = () => {
    const light = document.documentElement.dataset.theme === 'light';
    themeBtn.innerHTML = icon(light ? 'sun' : 'moon', 15);
  };
  paintThemeIcon();
  themeBtn?.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('deidrasm-theme', next);
    paintThemeIcon();
  });
  document.getElementById('top-btn')?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  document.querySelector('[data-about]')?.addEventListener('click', (e) => {
    e.preventDefault();
    toast('Recreated layout + AniList data. No video files are hosted here.');
  });

  /* prefill search box */
  const q = new URLSearchParams(location.search).get('q');
  if (q && input) input.value = q;
}

/* ------------------------------------------------------------- utilities */

export function watchlist() {
  const read = () => {
    try {
      const data = JSON.parse(localStorage.getItem('deidrasm-list') || '{}');
      return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
    } catch { return {}; }
  };
  return {
    all: read,
    has: (id) => Boolean(read()[id]),
    toggle(id) {
      const data = read();
      if (data[id]) delete data[id];
      else data[id] = Date.now();
      localStorage.setItem('deidrasm-list', JSON.stringify(data));
      return Boolean(data[id]);
    },
  };
}

export function historyStore() {
  const read = () => {
    try {
      const data = JSON.parse(localStorage.getItem('deidrasm-history') || '[]');
      return Array.isArray(data) ? data : [];
    } catch { return []; }
  };
  return {
    all: read,
    add(entry) {
      const list = read().filter((x) => !(x.id === entry.id && x.ep === entry.ep));
      list.unshift({ ...entry, at: Date.now() });
      localStorage.setItem('deidrasm-history', JSON.stringify(list.slice(0, 60)));
    },
  };
}
