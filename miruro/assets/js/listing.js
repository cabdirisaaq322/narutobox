/* Listing page logic — powers both search.html (filters) and browse.html (tabs). */
import {
  api, GENRES, FORMATS, STATUSES, SEASONS, SORTS, title,
} from './api.js';
import { cardHTML, skeletonCards, mountChrome, esc, icon } from './ui.js';

const mode = document.body.dataset.mode || 'search';
mountChrome({ active: mode === 'browse' ? 'browse.html' : 'search.html' });

const params = new URLSearchParams(location.search);
const state = {
  q: params.get('q') || '',
  genre: params.get('genre') || '',
  year: params.get('year') || '',
  season: params.get('season') || '',
  format: params.get('format') || '',
  status: params.get('status') || '',
  sort: params.get('sort') || (mode === 'browse' ? 'TRENDING_DESC' : ''),
  page: Number(params.get('page') || 1),
};

const results = document.getElementById('results');
const pager = document.getElementById('pager');

/* ------------------------------------------------------------- filter ui */

function fillSelects() {
  const yearNow = new Date().getFullYear() + 2;
  const genre = document.getElementById('f-genre');
  if (!genre) return;
  genre.insertAdjacentHTML('beforeend', GENRES.map((g) => `<option value="${g}">${g}</option>`).join(''));
  document.getElementById('f-year').insertAdjacentHTML('beforeend',
    Array.from({ length: 30 }, (_, i) => yearNow - i).map((y) => `<option value="${y}">${y}</option>`).join(''));
  document.getElementById('f-season').insertAdjacentHTML('beforeend',
    SEASONS.map(([v, l]) => `<option value="${v}">${l}</option>`).join(''));
  document.getElementById('f-format').insertAdjacentHTML('beforeend',
    FORMATS.map(([v, l]) => `<option value="${v}">${l}</option>`).join(''));
  document.getElementById('f-status').insertAdjacentHTML('beforeend',
    STATUSES.map(([v, l]) => `<option value="${v}">${l}</option>`).join(''));
  document.getElementById('f-sort').insertAdjacentHTML('beforeend',
    SORTS.map(([v, l]) => `<option value="${v}">${l}</option>`).join(''));

  document.getElementById('f-q').value = state.q;
  genre.value = state.genre;
  document.getElementById('f-year').value = state.year;
  document.getElementById('f-season').value = state.season;
  document.getElementById('f-format').value = state.format;
  document.getElementById('f-status').value = state.status;
  document.getElementById('f-sort').value = state.sort;
}

function syncUrl() {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(state)) if (v && !(k === 'page' && Number(v) === 1)) p.set(k, v);
  const qs = p.toString();
  history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
}

/* ---------------------------------------------------------------- render */

async function load() {
  results.innerHTML = skeletonCards(12);
  const sort = state.sort || (mode === 'browse' ? 'TRENDING_DESC' : 'TRENDING_DESC');
  try {
    const { media, info } = await api.list({
      page: state.page,
      perPage: 30,
      sort,
      search: state.q || undefined,
      genre: state.genre || undefined,
      year: state.year ? Number(state.year) : undefined,
      season: state.season || undefined,
      format: state.format || undefined,
      status: state.status || undefined,
    });

    results.innerHTML = media.length
      ? media.map(cardHTML).join('')
      : `<div class="empty" style="grid-column:1/-1">No anime matched those filters.</div>`;

    const count = document.getElementById('result-count');
    if (count) count.textContent = info?.total ? `${info.total.toLocaleString()} results` : '';

    document.getElementById('page-sub').textContent = state.q
      ? `Results for “${state.q}”`
      : mode === 'browse'
        ? 'Airing, finished and upcoming anime'
        : 'Filter thousands of titles';

    pager.innerHTML = `
      <button data-page="-1" ${state.page <= 1 ? 'disabled' : ''} aria-label="Previous page">${icon('chevronLeft', 16)}</button>
      <span class="count">${info?.currentPage || 1} / ${info?.lastPage || 1}</span>
      <button data-page="1" ${info?.hasNextPage ? '' : 'disabled'} aria-label="Next page">${icon('chevronRight', 16)}</button>`;
  } catch (err) {
    results.innerHTML = `<div class="error-box" style="grid-column:1/-1">${icon('info')}<span>${esc(err.message)}</span></div>`;
    pager.innerHTML = '';
  }
}

/* ----------------------------------------------------------------- wiring */

function bindFilters() {
  const form = document.getElementById('filters');
  if (!form) return;
  const onChange = () => {
    state.q = document.getElementById('f-q').value.trim();
    state.genre = document.getElementById('f-genre').value;
    state.year = document.getElementById('f-year').value;
    state.season = document.getElementById('f-season').value;
    state.format = document.getElementById('f-format').value;
    state.status = document.getElementById('f-status').value;
    state.sort = document.getElementById('f-sort').value;
    state.page = 1;
    syncUrl();
    load();
  };
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('change', onChange);
  let t;
  document.getElementById('f-q').addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(onChange, 420);
  });
  document.getElementById('clear-btn').addEventListener('click', () => {
    Object.assign(state, { q: '', genre: '', year: '', season: '', format: '', status: '', sort: '', page: 1 });
    document.getElementById('f-q').value = '';
    ['f-genre', 'f-year', 'f-season', 'f-format', 'f-status', 'f-sort'].forEach((id) => { document.getElementById(id).value = ''; });
    syncUrl();
    load();
  });
}

function bindTabs() {
  document.querySelectorAll('[data-sort]').forEach((b) => {
    b.setAttribute('aria-selected', String(b.dataset.sort === (state.sort || 'TRENDING_DESC')));
    b.addEventListener('click', () => {
      state.sort = b.dataset.sort;
      state.page = 1;
      document.querySelectorAll('[data-sort]').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
      syncUrl();
      load();
    });
  });
}

pager.addEventListener('click', (e) => {
  const b = e.target.closest('[data-page]');
  if (!b || b.disabled) return;
  state.page = Math.max(1, state.page + Number(b.dataset.page));
  syncUrl();
  load();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

fillSelects();
bindFilters();
bindTabs();
load();
