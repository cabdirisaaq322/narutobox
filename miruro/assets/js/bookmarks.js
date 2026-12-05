import { api } from './api.js';
import { mountChrome, cardHTML, skeletonCards, icon, watchlist } from './ui.js';

mountChrome({ active: 'bookmarks.html' });

const grid = document.getElementById('bookmark-grid');
const ids = Object.keys(watchlist().all())
  .map(Number)
  .filter((id) => Number.isSafeInteger(id) && id > 0);

if (!ids.length) {
  grid.innerHTML = `<div class="empty" style="grid-column:1/-1">No bookmarks yet. Open any anime and press <b>Add to list</b>.</div>`;
} else {
  grid.innerHTML = skeletonCards(Math.min(ids.length, 24));
  try {
    const items = await Promise.all(ids.slice(0, 24).map((id) => api.media(id).catch(() => null)));
    grid.innerHTML = items.filter(Boolean).map(cardHTML).join('')
      || `<div class="empty" style="grid-column:1/-1">${icon('info')} Could not load your saved titles.</div>`;
  } catch (err) {
    grid.innerHTML = `<div class="empty" style="grid-column:1/-1">${err.message}</div>`;
  }
}
