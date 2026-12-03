// Tiny zero-dependency static server for the clone.
//   node server.js            -> http://localhost:5173
//   PORT=8080 node server.js  -> http://localhost:8080
const zlib = require('zlib');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 5173);
const CACHE_EXT = new Set(['.css','.js','.mjs','.svg','.png','.jpg','.jpeg','.webp','.ico','.woff2','.map','.json']);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

/* MyAnimeList lookup proxy.
   api.myanimelist.net sends no CORS headers, so the browser cannot call it
   directly. The client id stays on the server: set MAL_CLIENT_ID to override. */
const MAL_CLIENT_ID = process.env.MAL_CLIENT_ID || 'd07391c8518f80dc78b96c824b067293';

async function malLookup(url, res) {
  const id = url.searchParams.get('id');
  const q = url.searchParams.get('q') || '';
  if (id !== null && !/^\d+$/.test(id)) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'invalid id' }));
    return;
  }
  if (id === null && !q.trim()) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'missing id or q' }));
    return;
  }
  try {
    const apiUrl = id !== null
      ? `https://api.myanimelist.net/v2/anime/${id}?fields=id,title,mean`
      : `https://api.myanimelist.net/v2/anime?q=${encodeURIComponent(q)}&limit=1&fields=id,title,mean`;
    const upstream = await fetch(
      apiUrl,
      { headers: { 'X-MAL-CLIENT-ID': MAL_CLIENT_ID } }
    );
    const json = await upstream.json();
    if (!upstream.ok) {
      res.writeHead(upstream.status === 404 ? 404 : 502, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: json?.message || `MyAnimeList responded ${upstream.status}` }));
      return;
    }
    const node = id !== null ? json : json?.data?.[0]?.node ?? null;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      id: node?.id ?? null,
      title: node?.title ?? null,
      mean: node?.mean ?? null,
    }));
  } catch (err) {
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: String(err.message || err) }));
  }
}

const server = http.createServer((req, res) => {
  let url;
  let pathname;
  try {
    url = new URL(req.url, 'http://localhost');
    pathname = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400).end('Bad request');
    return;
  }

  if (pathname === '/api/mal') {
    malLookup(url, res);
    return;
  }

  if (pathname === '/' || pathname === '') pathname = '/home.html';

  // strip trailing slash -> index
  let filePath = path.normalize(path.join(ROOT, pathname));
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }

    fs.readFile(filePath, (err, buf) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`<!doctype html><body style="background:#080808;color:#e8e8e8;font:16px system-ui;padding:40px">
          <h1 style="color:#ff4500">404</h1><p>Not found: ${pathname}</p><p><a style="color:#b5a8ff" href="/home.html">Back home</a></p></body>`);
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      const headers = {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': CACHE_EXT.has(ext) ? 'public, max-age=31536000, immutable' : 'no-cache',
      };
      const accept = req.headers['accept-encoding'] || '';
      if (accept.includes('gzip') && buf.length > 1024) {
        zlib.gzip(buf, (e, gz) => {
          if (e) { res.writeHead(200, headers); res.end(buf); return; }
          res.writeHead(200, { ...headers, 'Content-Encoding': 'gzip', 'Vary': 'Accept-Encoding' });
          res.end(gz);
        });
      } else {
        res.writeHead(200, headers);
        res.end(buf);
      }
    });
});

server.listen(PORT, () => {
  console.log(`\n  NarutoBox running:   http://localhost:${PORT}\n  serving:             ${ROOT}\n`);
});
