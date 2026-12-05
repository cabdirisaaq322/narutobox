/* AniList GraphQL client — the same public metadata source the real site uses.
   Documentation: https://docs.anilist.co/  (public API, no key, CORS enabled). */

const ENDPOINT = 'https://graphql.anilist.co';
const CACHE = new Map();
const DEFAULT_TTL = 5 * 60 * 1000;

/* ---------------------------------------------------------------- queries */

const MEDIA_CORE = `
  id
  idMal
  title { romaji english native }
  description(asHtml: false)
  coverImage { extraLarge large color }
  bannerImage
  averageScore
  meanScore
  popularity
  favourites
  episodes
  duration
  format
  status
  season
  seasonYear
  genres
  isAdult
  nextAiringEpisode { episode timeUntilAiring }
  studios(isMain: true) { nodes { name } }
`;

const MEDIA_FULL = `
  ${MEDIA_CORE}
  source
  countryOfOrigin
  trailer { id site }
  externalLinks { id site url type }
  streamingEpisodes { title thumbnail url site }
  characters(perPage: 14, sort: [ROLE, RELEVANCE, ID]) {
    edges { role node { id name { full } image { large } } }
  }
  relations {
    edges { relationType node { id type format status title { romaji english } coverImage { large } } }
  }
  recommendations(perPage: 14, sort: RATING_DESC) {
    nodes { rating mediaRecommendation { id format averageScore title { romaji english } coverImage { large } } }
  }
`;

const LIST_QUERY = `
  query ($page: Int, $perPage: Int, $sort: [MediaSort], $search: String, $genre: String,
         $year: Int, $season: MediaSeason, $format: MediaFormat, $status: MediaStatus) {
    Page(page: $page, perPage: $perPage) {
      pageInfo { currentPage lastPage total hasNextPage }
      media(type: ANIME, isAdult: false, sort: $sort, search: $search, genre: $genre,
            seasonYear: $year, season: $season, format: $format, status: $status) {
        ${MEDIA_CORE}
      }
    }
  }
`;

const TRENDING_QUERY = `
  query ($perPage: Int) {
    Page(page: 1, perPage: $perPage) {
      media(type: ANIME, isAdult: false, sort: TRENDING_DESC) { ${MEDIA_CORE} }
    }
  }
`;

const MEDIA_BY_ID = `
  query ($id: Int) { Media(id: $id, type: ANIME) { ${MEDIA_FULL} } }
`;

const SCHEDULE_QUERY = `
  query ($from: Int, $to: Int) {
    Page(page: 1, perPage: 60) {
      airingSchedules(airingAt_greater: $from, airingAt_lesser: $to, sort: TIME) {
        airingAt
        episode
        media { id format title { romaji english } coverImage { large } }
      }
    }
  }
`;

const GENRE_COLLECTION = `
  query { GenreCollection }
`;

/* ----------------------------------------------------------------- client */

export async function gql(query, variables = {}, { ttl = DEFAULT_TTL, key } = {}) {
  const cacheKey = key || `${query.length}:${JSON.stringify(variables)}`;
  const hit = CACHE.get(cacheKey);
  if (hit && Date.now() - hit.at < ttl) return hit.data;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables }),
    signal: controller.signal,
  });
  clearTimeout(timer);

  if (!res.ok) {
    throw new Error(`AniList responded ${res.status}${res.status === 429 ? ' (rate limited — wait a moment)' : ''}`);
  }
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors[0].message || 'AniList query failed');

  CACHE.set(cacheKey, { at: Date.now(), data: json.data });
  return json.data;
}

/* ------------------------------------------------------------- endpoints */

export const api = {
  trending: (perPage = 12) =>
    gql(TRENDING_QUERY, { perPage }, { key: `trending:${perPage}` }).then((d) => d.Page.media),

  list: ({ page = 1, perPage = 20, sort = 'TRENDING_DESC', search, genre, year, season, format, status } = {}) =>
    gql(
      LIST_QUERY,
      { page, perPage, sort: [sort], search: search || undefined, genre, year, season, format, status },
      { key: `list:${page}:${perPage}:${sort}:${search || ''}:${genre || ''}:${year || ''}:${season || ''}:${format || ''}:${status || ''}` }
    ).then((d) => ({ media: d.Page.media, info: d.Page.pageInfo })),

  media: (id) => gql(MEDIA_BY_ID, { id: Number(id) }, { key: `media:${id}` }).then((d) => d.Media),

  schedule: (from, to) =>
    gql(SCHEDULE_QUERY, { from, to }, { key: `sched:${from}:${to}` }).then((d) => d.Page.airingSchedules),

  genres: () => gql(GENRE_COLLECTION, {}, { key: 'genres', ttl: 24 * 3600 * 1000 }).then((d) => d.GenreCollection),
};

export async function malMedia(id) {
  const res = await fetch(`/api/mal?id=${encodeURIComponent(id)}`);
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error || `MyAnimeList responded ${res.status}`);
  }
  return json;
}

/* --------------------------------------------------------------- helpers */

export const GENRES = [
  'Action', 'Adventure', 'Comedy', 'Drama', 'Ecchi', 'Fantasy', 'Horror', 'Mahou Shoujo',
  'Mecha', 'Music', 'Mystery', 'Psychological', 'Romance', 'Sci-Fi', 'Slice of Life',
  'Sports', 'Supernatural', 'Thriller',
];

export const FORMATS = [
  ['TV', 'TV'], ['TV_SHORT', 'TV Short'], ['ONA', 'ONA'], ['OVA', 'OVA'],
  ['MOVIE', 'Movie'], ['SPECIAL', 'Special'], ['MUSIC', 'Music'],
];

export const STATUSES = [
  ['RELEASING', 'Airing'], ['FINISHED', 'Finished'], ['NOT_YET_RELEASED', 'Upcoming'], ['HIATUS', 'Hiatus'],
];

export const SEASONS = [['WINTER', 'Winter'], ['SPRING', 'Spring'], ['SUMMER', 'Summer'], ['FALL', 'Fall']];

export const SORTS = [
  ['TRENDING_DESC', 'Trending'], ['POPULARITY_DESC', 'Popular'], ['SCORE_DESC', 'Top rated'],
  ['START_DATE_DESC', 'Newest'], ['FAVOURITES_DESC', 'Favourites'], ['TITLE_ROMAJI', 'A–Z'],
];

/* Official streaming destinations AniList exposes per title. */
export const STREAM_SITES = [
  'Crunchyroll', 'Netflix', 'Hulu', 'Amazon Prime Video', 'Disney Plus', 'HIDIVE',
  'Bilibili TV', 'Muse Asia', 'YouTube', 'iQIYI', 'Viz Media', 'Retrocrush', 'Tubi',
  'Apple TV', 'Max', 'Ani-One Asia',
];

export const officialLinks = (m) =>
  (m?.externalLinks || []).filter(
    (l) => l?.url && (l.type === 'STREAMING' || STREAM_SITES.includes(l.site))
  );

export const title = (m) => m?.title?.english || m?.title?.romaji || m?.title?.native || 'Untitled';

export const altTitle = (m) => {
  const t = m?.title || {};
  const main = title(m);
  return [t.romaji, t.native].filter((v) => v && v !== main)[0] || '';
};

export const formatLabel = (f) =>
  ({ TV: 'TV', TV_SHORT: 'TV SHORT', ONA: 'ONA', OVA: 'OVA', MOVIE: 'MOVIE', SPECIAL: 'SPECIAL', MUSIC: 'MUSIC' }[f] ||
    (f || '').replace(/_/g, ' '));

export const statusLabel = (s) =>
  ({ RELEASING: 'Airing', FINISHED: 'Finished', NOT_YET_RELEASED: 'Upcoming', CANCELLED: 'Cancelled', HIATUS: 'Hiatus' }[s] || s || '');

export const seasonLabel = (season, year) => {
  if (!season && !year) return '';
  const s = { WINTER: 'Winter', SPRING: 'Spring', SUMMER: 'Summer', FALL: 'Fall' }[season] || '';
  return [s, year].filter(Boolean).join(' ');
};

export const episodeCount = (m) => m?.episodes ?? (m?.nextAiringEpisode ? Math.max(0, m.nextAiringEpisode.episode - 1) : null);

export const availableEpisodeCount = (m, streamEpisodeCount = 0) => {
  const nextEpisode = Number(m?.nextAiringEpisode?.episode);
  if (Number.isFinite(nextEpisode) && nextEpisode > 0) return Math.max(0, nextEpisode - 1);
  if (m?.status === 'NOT_YET_RELEASED') return 0;
  if (m?.status === 'FINISHED') return m.episodes ?? streamEpisodeCount;
  return streamEpisodeCount;
};

export const scoreLabel = (m) => (m?.averageScore ? String(m.averageScore) : '—');

export const durationLabel = (m) => (m?.duration ? `${m.duration} mins` : '');

export const plainText = (html) =>
  (html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#039;|&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();

export const slugify = (s) =>
  (s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

export const mediaHref = (m, kind = 'info') =>
  `/${kind}.html?id=${m.id}&slug=${encodeURIComponent(slugify(title(m)))}`;

export const countdown = (seconds) => {
  if (!seconds || seconds < 0) return '';
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d}D ${h}H`;
  if (h > 0) return `${h}H ${m}M`;
  return `${m}M`;
};

export const timeOf = (unix) =>
  new Date(unix * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

export const dayName = (date) => date.toLocaleDateString([], { weekday: 'short' });
