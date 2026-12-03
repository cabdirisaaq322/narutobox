import { api } from './api.js';
import { mountChrome, cardHTML, skeletonCards, icon } from './ui.js';

mountChrome({ active: 'bookmarks.html' });

const grid = document.getElementById('bookmark-grid');
const ids = Object.keys(JSON.parse(localStorage.getItem('deidrasm-list') || '{}')).map(Number);

if (!ids.length) {
  grid.innerHTML = `<div class="empty" style="grid-column:1/-1">No bookmarks yet. Open any anime and press <b>Add to list</b>.</div>`;
} else {
  grid.innerHTML = skeletonCards(ids.length);
  try {
    const items = await Promise.all(ids.slice(0, 24).map((id) => api.media(id).catch(() => null)));
    grid.innerHTML = items.filter(Boolean).map(cardHTML).join('')
      || `<div class="empty" style="grid-column:1/-1">${icon('info')} Could not load your saved titles.</div>`;
  } catch (err) {
    grid.innerHTML = `<div class="empty" style="grid-column:1/-1">${err.message}</div>`;
  }
}
