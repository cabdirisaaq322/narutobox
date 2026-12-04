// Navigate a CDP page, wait, capture a full-page screenshot, report console errors.
// Usage: node tools/shot.js <ws-page-endpoint> <url> <outPng> [width] [height] [waitMs]
const fs = require('fs');

const [, , wsUrl, url, outPng, w = '1440', h = '900', waitMs = '2600'] = process.argv;

let id = 0;
const pending = new Map();
const logs = [];
const errors = [];

function send(ws, method, params = {}) {
  return new Promise((resolve, reject) => {
    const msgId = ++id;
    pending.set(msgId, { resolve, reject });
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });
}

(async () => {
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('ws error')); });

  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
      return;
    }
    if (msg.method === 'Runtime.consoleAPICalled') {
      const text = (msg.params.args || []).map((a) => a.value ?? a.description ?? a.type).join(' ');
      logs.push(`${msg.params.type}: ${text}`);
      if (msg.params.type === 'error') errors.push(text);
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails;
      errors.push(d.exception?.description || d.text);
    }
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
      errors.push(msg.params.entry.text);
    }
  };

  await send(ws, 'Page.enable');
  await send(ws, 'Runtime.enable');
  await send(ws, 'Log.enable');
  await send(ws, 'Emulation.setDeviceMetricsOverride', {
    width: Number(w), height: Number(h), deviceScaleFactor: 1, mobile: false,
  });

  await send(ws, 'Page.navigate', { url });
  await new Promise((r) => setTimeout(r, Number(waitMs)));

  // force lazy images to load before the full-page capture
  await send(ws, 'Runtime.evaluate', {
    expression: `(async () => {
      document.querySelectorAll('img[loading="lazy"]').forEach(i => { i.loading = 'eager'; });
      const step = window.innerHeight * 0.8;
      for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise(r => setTimeout(r, 100));
      }
      window.scrollTo(0, 0);
      const deadline = Date.now() + 6000;
      while (Date.now() < deadline) {
        const pending = [...document.images].filter(i => !i.complete && i.src);
        if (!pending.length) break;
        await new Promise(r => setTimeout(r, 150));
      }
      return document.images.length;
    })()`,
    awaitPromise: true,
  });
  await new Promise((r) => setTimeout(r, 500));

  const metrics = await send(ws, 'Runtime.evaluate', {
    expression: `({h: document.documentElement.scrollHeight, w: document.documentElement.scrollWidth, title: document.title})`,
    returnByValue: true,
  });

  const { h: sh, w: sw } = metrics.result.value;
  const shot = await send(ws, 'Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: true,
    clip: { x: 0, y: 0, width: sw, height: Math.min(sh, 9000), scale: 1 },
  });
  fs.writeFileSync(outPng, Buffer.from(shot.data, 'base64'));

  console.log(JSON.stringify({
    title: metrics.result.value.title,
    scroll: [sw, sh],
    png: outPng,
    errors: errors.slice(0, 12),
    logs: logs.slice(0, 12),
  }, null, 2));

  ws.close();
  process.exit(0);
})().catch((e) => { console.error('shot failed:', e.message); process.exit(1); });
