const query = `query { Page(perPage: 3) { media(sort: TRENDING_DESC, type: ANIME) { id title { romaji english } coverImage { extraLarge } averageScore episodes status format } } }`;

(async () => {
  const res = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query }),
  });
  console.log('status', res.status, 'cors', res.headers.get('access-control-allow-origin'));
  const json = await res.json();
  console.log(JSON.stringify(json).slice(0, 900));
})().catch((e) => {
  console.error('FAILED', e.message);
  process.exit(1);
});
