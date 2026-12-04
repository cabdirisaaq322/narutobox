/* Airing-schedule widget (used by the home sidebar and the schedule page). */
import { api, title, timeOf, dayName, formatLabel } from './api.js';
import { esc, icon } from './ui.js';

const DAYS = 7;

export function startOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export async function fetchWeek() {
  const from = Math.floor(startOfDay().getTime() / 1000);
  const to = from + DAYS * 86400;
  const rows = await api.schedule(from, to);
  const buckets = new Map();
  for (let i = 0; i < DAYS; i += 1) {
    const d = new Date(from * 1000 + i * 86400000);
    buckets.set(d.toDateString(), { date: d, items: [] });
  }
  for (const row of rows) {
    const key = new Date(row.airingAt * 1000).toDateString();
    const bucket = buckets.get(key);
    if (bucket) bucket.items.push(row);
  }
  return [...buckets.values()];
}

export async function mountSchedulePanel(host, { compact = true } = {}) {
  if (!host) return;
  host.innerHTML = `<div class="sched-eyebrow">Estimated</div><h3 class="sched-title">Airing Schedule</h3>
    <div class="sched-list"><div class="skeleton" style="height:150px"></div></div>`;

  let week;
  try {
    week = await fetchWeek();
  } catch (err) {
    host.innerHTML = `<div class="error-box">${icon('info')}<span>${esc(err.message)}</span></div>`;
    return;
  }

  const todayIndex = 0;
  let selected = todayIndex;

  host.innerHTML = `
    <div class="sched-eyebrow">Estimated</div>
    <h3 class="sched-title">Airing Schedule</h3>
    <div class="sched-days" role="tablist">
      ${week.map((b, i) => `${i ? '<span class="sep">/</span>' : ''}
        <button role="tab" data-day="${i}" aria-selected="${i === selected}">${dayName(b.date)}</button>`).join('')}
    </div>
    <div class="sched-list" id="sched-body"></div>
    <a class="expand-btn" href="/schedule.html" style="margin-top:10px;text-decoration:none;font-size:11.5px">View more</a>`;

  const body = host.querySelector('#sched-body');
  const paint = (i) => {
    selected = i;
    host.querySelectorAll('[data-day]').forEach((b, idx) => b.setAttribute('aria-selected', String(idx === i)));
    const items = week[i].items.slice(0, compact ? 8 : 40);
    body.innerHTML = items.length
      ? items.map((row) => `
        <a class="sched-item" href="/watch.html?id=${row.media.id}&ep=${row.episode}">
          <time>${timeOf(row.airingAt)}</time>
          <span class="show"><span class="t">${esc(title(row.media))}</span><span class="ep">EP ${row.episode}</span></span>
        </a>`).join('')
      : `<div class="empty" style="padding:22px 8px;border:0">No episodes scheduled.</div>`;
  };
  paint(selected);
  host.querySelector('.sched-days').addEventListener('click', (e) => {
    const b = e.target.closest('[data-day]');
    if (b) paint(Number(b.dataset.day));
  });
}
