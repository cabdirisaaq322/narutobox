import { mountChrome, esc, icon, historyStore } from './ui.js';

mountChrome({ active: 'history.html' });

const host = document.getElementById('history-list');
const entries = historyStore().all();

if (!entries.length) {
  host.innerHTML = `<div class="empty" style="border:0">Nothing watched yet. <a href="/home.html" style="color:#b5a8ff">Find something to watch</a></div>`;
} else {
  host.innerHTML = entries.map((e) => `
    <a class="ep-row" href="/watch.html?id=${e.id}&ep=${e.ep}">
      <span class="n">EP</span>
      ${e.thumb ? `<img loading="lazy" src="${e.thumb}" alt="">` : ''}
      <span class="t">${esc(e.title || '')} — Episode ${e.ep}</span>
      <span class="play-mini">${icon('play', 13)}</span>
    </a>`).join('');
}
