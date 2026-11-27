const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const OUT = path.resolve('docs/screenshots');
const PORT = 9333;
fs.mkdirSync(OUT, { recursive: true });

const edge = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  '--remote-debugging-port=' + PORT,
  '--user-data-dir=' + path.resolve('.edge-profile'),
  '--window-size=1440,1000', 'http://127.0.0.1:8080/'
], { stdio: 'ignore' });

const sleep = ms => new Promise(r => setTimeout(r, ms));
const getJSON = url => new Promise((resolve, reject) => {
  http.get(url, res => {
    let d = '';
    res.on('data', c => d += c);
    res.on('end', () => { try { resolve(JSON.parse(d)); } catch (e) { reject(e); } });
  }).on('error', reject);
});

async function main() {
  let targets;
  for (let i = 0; i < 30; i++) {
    try { targets = await getJSON(`http://127.0.0.1:${PORT}/json`); if (targets.length) break; } catch (e) {}
    await sleep(400);
  }
  if (!targets) throw new Error('Edge did not start');
  const page = targets.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const n = ++id;
    pending.set(n, m => m.error ? reject(new Error(JSON.stringify(m.error))) : resolve(m.result));
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  const evaluate = async expression => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
    return r.result ? r.result.value : undefined;
  };
  const shot = async name => {
    await sleep(900);
    const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
    fs.writeFileSync(path.join(OUT, name), Buffer.from(r.data, 'base64'));
    console.log('saved', name);
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://127.0.0.1:8080/' });
  await sleep(1600);
  await shot('01-login.png');

  await evaluate(`(async()=>{const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'admin',password:'123456'})});const d=await r.json();localStorage.setItem('wo_token',d.token);localStorage.setItem('wo_user',JSON.stringify(d.user));location.reload();return true})()`);
  await sleep(2600);
  await shot('02-dashboard.png');

  await evaluate(`document.querySelector('[data-view="tickets"]').click()`);
  await sleep(1400);
  await shot('03-tickets.png');

  await evaluate(`document.querySelector('#ticketTable .table-row[data-id]').click()`);
  await sleep(1200);
  await shot('04-ticket-detail.png');

  await evaluate(`document.querySelector('#drawerClose').click();document.querySelector('[data-view="analytics"]').click()`);
  await sleep(1400);
  await shot('05-analytics.png');

  await evaluate(`document.querySelector('#newTicketBtn').click()`);
  await sleep(700);
  await shot('06-create-ticket.png');

  ws.close();
  edge.kill();
}
main().catch(e => { console.error(e); edge.kill(); process.exit(1); });
