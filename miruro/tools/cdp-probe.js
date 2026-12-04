// Minimal CDP probe: full-page screenshot + computed styles + CSS variables.
// Usage: node tools/cdp-probe.js <ws-page-endpoint> <outDir>
const fs = require('fs');
const path = require('path');

const [, , wsUrl, outDir] = process.argv;

let id = 0;
const pending = new Map();
let ws;

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const msgId = ++id;
    pending.set(msgId, { resolve, reject });
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });
}

function evaluate(expression, awaitPromise = true) {
  return send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise }).then((r) => {
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 800));
    return r.result.value;
  });
}

(async () => {
  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = (e) => rej(new Error('ws error'));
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

  await send('Page.enable');
  await send('Runtime.enable');

  const metrics = await evaluate(`(() => {
    const d = document.documentElement;
    return {
      scrollHeight: d.scrollHeight, scrollWidth: d.scrollWidth,
      innerWidth: window.innerWidth, innerHeight: window.innerHeight, dpr: window.devicePixelRatio,
      title: document.title,
      fonts: [...document.fonts].map(f => f.family + ' ' + f.weight + ' ' + f.style).filter((v,i,a)=>a.indexOf(v)===i).slice(0,30)
    };
  })()`);

  const shot = await send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: true,
    clip: { x: 0, y: 0, width: metrics.scrollWidth, height: Math.min(metrics.scrollHeight, 16000), scale: 1 },
  });
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'ref-full.png'), Buffer.from(shot.data, 'base64'));

  const styleProbe = await evaluate(`(() => {
    const pick = (el, props) => {
      if (!el) return null;
      const cs = getComputedStyle(el);
      const o = {};
      for (const p of props) o[p] = cs.getPropertyValue(p);
      const r = el.getBoundingClientRect();
      o.__rect = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      o.__tag = el.tagName.toLowerCase();
      o.__cls = (el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || '').toString().slice(0, 200);
      return o;
    };
    const box = ['display','position','background-color','background-image','color','font-family','font-size','font-weight','line-height','letter-spacing','text-transform','padding','margin','border-radius','border','box-shadow','backdrop-filter','width','height','gap','flex-direction','align-items','justify-content','grid-template-columns','opacity','z-index'];
    const text = ['font-family','font-size','font-weight','line-height','letter-spacing','color','text-transform','background-image','-webkit-text-fill-color','-webkit-background-clip'];
    return {
      html: pick(document.documentElement, box),
      body: pick(document.body, box),
      nav: pick(document.querySelector('header, nav, [class*="nav"]'), box),
      searchInput: pick(document.querySelector('input[type="search"], input[placeholder]'), [...box, ...text]),
      h1: pick(document.querySelector('h1'), text),
      h2: pick(document.querySelector('h2'), text),
      h3: pick(document.querySelector('h3'), text),
      button: pick(document.querySelector('button'), [...box, ...text]),
      link: pick(document.querySelector('a'), box),
      card: pick(document.querySelector('[class*="card"], [class*="Card"]'), box),
      chips: [...document.querySelectorAll('a[href*="genre="]')].slice(0,3).map(e => pick(e, [...box, ...text]))
    };
  })()`);

  const cssVars = await evaluate(`(async () => {
    const out = { vars: {}, rules: [], sheets: [] };
    const seen = new Set();
    for (const sheet of document.styleSheets) {
      let rules;
      try { rules = sheet.cssRules; } catch (e) { out.sheets.push({ href: sheet.href, error: 'CORS' }); continue; }
      out.sheets.push({ href: sheet.href, count: rules.length });
      for (const r of rules) {
        if (r.style && r.selectorText) {
          const cssText = r.style.cssText;
          if (cssText.includes('--')) {
            for (const prop of r.style) {
              if (prop.startsWith('--')) out.vars[prop] = r.style.getPropertyValue(prop).trim();
            }
          }
          if (/^(?::root|html|body|[\x2a])/.test(r.selectorText) && out.rules.length < 40) {
            out.rules.push({ sel: r.selectorText.slice(0, 120), css: cssText.slice(0, 1200) });
          }
        }
      }
    }
    out.varCount = Object.keys(out.vars).length;
    return out;
  })()`);

  fs.writeFileSync(path.join(outDir, 'metrics.json'), JSON.stringify(metrics, null, 2));
  fs.writeFileSync(path.join(outDir, 'styles.json'), JSON.stringify(styleProbe, null, 2));
  fs.writeFileSync(path.join(outDir, 'cssvars.json'), JSON.stringify(cssVars, null, 2));

  console.log(JSON.stringify({ metrics, varCount: cssVars.varCount, sheets: cssVars.sheets.length }, null, 2));
  ws.close();
  process.exit(0);
})().catch((e) => {
  console.error('probe failed:', e.message);
  process.exit(1);
});
