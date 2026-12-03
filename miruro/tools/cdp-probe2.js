// Deeper layout probe: boxes + key styles for the components we need to rebuild.
const fs = require('fs');
const [, , wsUrl, outFile] = process.argv;

let id = 0;
const pending = new Map();

function send(ws, method, params = {}) {
  return new Promise((resolve, reject) => {
    const msgId = ++id;
    pending.set(msgId, { resolve, reject });
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });
}

(async () => {
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = () => rej(new Error('ws error'));
  });
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    }
  };
  await send(ws, 'Runtime.enable');

  const expression = `(() => {
    const out = {};
    const info = (el) => {
      if (!el) return null;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        tag: el.tagName.toLowerCase(),
        cls: (el.className || '').toString().slice(0, 120),
        rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
        display: cs.display, pos: cs.position, bg: cs.backgroundColor, radius: cs.borderRadius,
        pad: cs.padding, gap: cs.gap, cols: cs.gridTemplateColumns, color: cs.color,
        fs: cs.fontSize, fw: cs.fontWeight, lh: cs.lineHeight, ls: cs.letterSpacing,
        tt: cs.textTransform, border: cs.border, shadow: cs.boxShadow, backdrop: cs.backdropFilter,
        overflow: cs.overflow, z: cs.zIndex, top: cs.top, left: cs.left, right: cs.right, bottom: cs.bottom,
        maxw: cs.maxWidth, minh: cs.minHeight
      };
    };
    const q = (s) => document.querySelector(s);
    const qa = (s, n = 6) => [...document.querySelectorAll(s)].slice(0, n);

    out.navTree = qa('header, nav, ._navbar_8b6kj_1').map(info);
    out.hero = qa('[class*="hero"], [class*="Hero"], [class*="swiper"]', 8).map(info);
    out.heroText = qa('[class*="title"], [class*="Title"]', 10).map(e => ({ ...info(e), text: (e.textContent || '').trim().slice(0, 80) }));
    out.buttons = qa('button', 12).map(e => ({ ...info(e), text: (e.textContent || '').trim().slice(0, 40) }));
    out.genreRow = qa('[class*="genre"], [class*="Genre"]', 5).map(info);
    out.grid = qa('[class*="grid"], [class*="Grid"]', 8).map(info);
    out.cards = qa('[class*="CardItem"], [class*="styledCardItem"], article', 6).map(e => ({ ...info(e), html: e.outerHTML.slice(0, 900) }));
    out.panels = qa('[class*="SideList"], [class*="side"], aside, [class*="panel"]', 8).map(info);
    out.tabs = qa('[class*="tab"], [role="tab"], [class*="Tab"]', 6).map(e => ({ ...info(e), text: (e.textContent || '').trim().slice(0, 40) }));
    out.footer = qa('footer', 3).map(e => ({ ...info(e), text: (e.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 500) }));
    out.bodyChildren = [...document.querySelectorAll('body > *')].map(info);
    out.mainChildren = [...(document.querySelector('main') || document.body).children].slice(0, 12).map(e => ({ ...info(e), text: (e.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 60) }));
    out.brandColor = getComputedStyle(document.documentElement).getPropertyValue('--brand');
    out.heroGradientEls = qa('[class*="overlay"], [class*="Overlay"], [class*="gradient"]', 6).map(e => ({ ...info(e), bgImage: getComputedStyle(e).backgroundImage.slice(0, 300) }));
    return out;
  })()`;

  const r = await send(ws, 'Runtime.evaluate', { expression, returnByValue: true });
  if (r.exceptionDetails) {
    console.error(JSON.stringify(r.exceptionDetails).slice(0, 1000));
    process.exit(1);
  }
  fs.writeFileSync(outFile, JSON.stringify(r.result.value, null, 2));
  console.log('wrote', outFile);
  ws.close();
  process.exit(0);
})().catch((e) => {
  console.error('probe2 failed:', e.message);
  process.exit(1);
});
