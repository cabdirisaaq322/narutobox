/* Where episodes come from.

   PROVIDERS — iframe players. Each entry:
     id        short key (stored in localStorage / ?server=)
     name      label shown in the UI
     url       template with placeholders
     needs     which external id the template requires: 'anilistid' | 'malid' | 'tmdbid'

   Placeholders: {anilistid} {malid} {tmdbid} {ep} {number} {type} {season}
*/
export const PROVIDERS = [
  {
    id: 'animeembed',
    name: 'Server 1',
    /* AniEmbed player with selectable subtitle/dub audio. */
    url: 'https://aniembed.se/e/{anilistid}/{ep}?lang={type}&autoplay=1&t=0',
    needs: 'anilistid',
  },
  {
    id: '1337embed',
    name: 'Server 2',
    /* Ad-free clean player taking AniList IDs directly with sub/dub audio toggle */
    url: 'https://1337embed.wtf/embed/anime/{anilistid}/{ep}?audio={type}',
    needs: 'anilistid',
  },
  {
    id: 'animeembed2',
    name: 'Server 3',
    /* AnimeEmbed player (track=sub|dub) */
    url: 'https://animeembed.com/embed/ani/{anilistid}/{ep}?track={type}&autoplay=1',
    needs: 'anilistid',
  },
  {
    id: 'anixo',
    name: 'Server 4',
    /* AniXo embed (sub|dub path) */
    url: 'https://anixo.buzz/embed/ani/{anilistid}/{ep}/{type}',
    needs: 'anilistid',
  },
  {
    id: 'vidrift',
    name: 'Server 5',
    /* VidRift anilist embed */
    url: 'https://embed.vidrift.net/embed/anilist/{anilistid}/{ep}',
    needs: 'anilistid',
  },
  {
    id: 'zoko',
    name: 'Server 6',
    /* ZokoAnime stream (sub|dub|hsub) */
    url: 'https://zokoanime.video/stream/anilist/{anilistid}/{ep}/{type}',
    needs: 'anilistid',
  },
  {
    id: 'supaplay',
    name: 'Server 7',
    /* SupaPlay AniList stream */
    url: 'https://supaplay.fun/stream/ani/{anilistid}/{ep}/{type}',
    needs: 'anilistid',
  },
];

/* Which provider loads first. */
export const DEFAULT_PROVIDER = 'animeembed';

/* Default audio track: 'sub' or 'dub'. The viewer can switch. */
export const DEFAULT_AUDIO = 'sub';

/* Direct-file mode (mp4 / webm / m3u8). Used only when every provider fails
   to produce a URL. Leave empty to disable. */
export const STREAM_URL = '';
export const resolveStream = null;
