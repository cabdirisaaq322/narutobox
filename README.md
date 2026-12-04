# NarutoBox — anime discovery UI

A custom anime discovery interface with layout inspiration from [miruro.cx](https://www.miruro.cx): similar information
architecture, spacing, palette and components, rebuilt from scratch with vanilla HTML/CSS/ES
modules and the public **AniList GraphQL API** for metadata.

No video files are hosted, proxied or scraped by this project.

---

## Run it

```bash
node server.js          # http://localhost:5173
# or
PORT=8080 node server.js
```

No dependencies, no build step. Any static file server works too (e.g. `python -m http.server`),
because routing is plain multi-page HTML with query strings.

Requires internet for the AniList API (`https://graphql.anilist.co`) and poster CDN
(`s4.anilist.co`), plus Google Fonts for **Geist**.

---

## Pages

| Page | File | What it does |
| --- | --- | --- |
| Home | `home.html` | Hero carousel (9 trending titles), genre strip, Airing / Popular / Top rated grid with paging, Top airing + Upcoming side panels, 7-day airing schedule, Just finished / Top movies rows |
| Browse | `browse.html` | Sort tabs (trending, popular, top rated, newest, favourites) + paging |
| Search | `search.html` | Text search + genre / year / season / format / status / sort filters, all shareable in the URL |
| Anime info | `info.html?id=` | Banner, cover, score, synopsis with read-more, episode grid, characters, recommendations, related, facts sidebar |
| Watch | `watch.html?id=&ep=` | Player shell with custom controls, episode list, prev/next, autoplay toggle, synopsis |
| Schedule | `schedule.html` | Full-week airing schedule with day tabs |
| History | `history.html` | Locally stored "continue watching" list |
| Bookmarks | `bookmarks.html` | Titles you added to your list (localStorage) |

## Player

Two modes, configured in `assets/js/config.js`:

**1. Embed providers** — the watch page offers the configured iframe players in
`assets/js/config.js`. Each provider declares its URL template and required ID.
Placeholders include `{anilistid}`, `{ep}` / `{number}`, and `{type}` (`sub` or
`dub`). The SUB / DUB selection is remembered in `localStorage`.

**2. Direct file** — `STREAM_URL` (or `resolveStream(id, ep)`) points at an
`.mp4`, `.webm`, or `.m3u8` file. HLS is loaded through hls.js from a CDN on
demand, so there is still no build step and no dependency in the repo.

Embed providers are third-party services; this project neither operates nor
endorses them.

---

## Structure

```
home.html  browse.html  search.html  info.html  watch.html  schedule.html
history.html  bookmarks.html  index.html
assets/css/app.css          design tokens + all components
assets/js/api.js            AniList client, caching, formatting helpers
assets/js/ui.js             icons, navbar, drawer, footer, cards, toasts
assets/js/home.js           hero carousel + home sections
assets/js/listing.js        shared search/browse logic
assets/js/info.js           detail page
assets/js/watch.js          player page
assets/js/schedule-widget.js  airing schedule widget
assets/js/schedule.js|history.js|bookmarks.js
server.js                   zero-dependency static server
ref/                        captures of the original site used for measurements
tools/                      CDP probes + screenshot tooling used while building
```

## What was measured from the original

Design tokens were read out of the live site's CSS custom properties and computed styles, then
re-implemented:

- palette: page `#080808`, panels `#141414`, cards `#181818`, text `#e8e8e8`, muted `#696969`,
  borders `rgba(245,245,245,.1)`, accent `#b5a8ff`, brand `#ff4500`
- type: Geist / Geist Mono, body 16px, nav 63px tall, body max-width 109rem
- layout: main column vs 398px sidebar, 5-column card grid, 43px tab bar, 33px genre chips,
  480px hero, 68×96 side-list thumbnails

## Notes / limitations

- **Not affiliated** with miruro.cx. Layout inspiration only; all code here is original.
- AniList is rate limited (≈90 req/min); responses are cached in memory per session.
- No accounts or comments; bookmarks, provider choice, and watch history are stored locally.
- Video is embedded from configured third-party providers; this project does not host, proxy, or scrape video files.
- `ref/` and `tools/` are build artifacts from the reverse-engineering pass and are not needed
  to run the site.
