// Capture the visible viewport (no scrolling) at a fixed size.
// Usage: node tools/shot-view.js <ws-page> <url> <outPng> [w] [h] [waitMs]
const fs = require('fs');
const [, , wsUrl, url, outPng, w = '1440', h = '900', waitMs = '5000'] = process.argv;

let id = 0; const pending = new Map();
function send(ws, method, params = {}) {
  return new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
}

(async () => {
  const ws = new WebSocket(wsUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('ws error')); });
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id); pending.delete(msg.id);
      msg.error ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result);
    }
  };
  await send(ws, 'Page.enable');
  await send(ws, 'Emulation.setDeviceMetricsOverride', { width: +w, height: +h, deviceScaleFactor: 1, mobile: false });
  await send(ws, 'Page.navigate', { url });
  await new Promise((r) => setTimeout(r, +waitMs));
  await send(ws, 'Runtime.evaluate', { expression: 'window.scrollTo(0,0)' });
  await new Promise((r) => setTimeout(r, 400));
  const shot = await send(ws, 'Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(outPng, Buffer.from(shot.data, 'base64'));
  console.log('wrote', outPng, fs.statSync(outPng).size);
  ws.close(); process.exit(0);
})().catch((e) => { console.error('shot-view failed:', e.message); process.exit(1); });
