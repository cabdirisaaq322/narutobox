// Quick DOM metrics probe for the local clone.
const [, , wsUrl, expr] = process.argv;
let id = 0; const pending = new Map();
function send(ws, m, p = {}) {
  return new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
}
(async () => {
  const ws = new WebSocket(wsUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('ws')); });
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { const { res, rej } = pending.get(msg.id); pending.delete(msg.id); msg.error ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result); }
  };
  await send(ws, 'Runtime.enable');
  const r = await send(ws, 'Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  console.log(JSON.stringify(r.result.value ?? r.exceptionDetails, null, 2));
  ws.close(); process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
