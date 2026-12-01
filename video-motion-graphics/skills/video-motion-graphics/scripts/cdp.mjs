// Cliente mínimo do Chrome DevTools Protocol: abre um Chromium headless e expõe send()/waitEvent(), sem dependências.
// Navegador: variável CHROME; senão o Chromium mais novo do Playwright; senão Chrome, Edge ou Chromium instalados.
// ffmpeg: variável FFMPEG; senão o binário do pacote Python imageio-ffmpeg em .tools/; senão o do PATH.
import { spawn } from 'node:child_process'; import os from 'node:os'; import path from 'node:path'; import fs from 'node:fs';

export function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const home = os.homedir();
  const pwRoots = [path.join(home, 'AppData/Local/ms-playwright'), path.join(home, 'Library/Caches/ms-playwright'), path.join(home, '.cache/ms-playwright')];
  const pwExes = ['chrome-win64/chrome.exe', 'chrome-win/chrome.exe', 'chrome-mac-arm64/Chromium.app/Contents/MacOS/Chromium',
    'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-linux64/chrome', 'chrome-linux/chrome'];
  for (const root of pwRoots) {
    if (!fs.existsSync(root)) continue;
    const dirs = fs.readdirSync(root).filter(d => /^chromium-\d+$/.test(d)).sort((a, b) => +b.split('-')[1] - +a.split('-')[1]);
    for (const d of dirs) for (const e of pwExes) { const exe = path.join(root, d, e); if (fs.existsSync(exe)) return exe; }
  }
  const fixed = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    path.join(home, 'AppData/Local/Google/Chrome/Application/chrome.exe'),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge',
  ];
  for (const exe of fixed) if (fs.existsSync(exe)) return exe;
  throw new Error('Chromium não encontrado: defina a variável CHROME com o caminho do executável do Chrome, Edge ou Chromium.');
}

export async function launch(port = 9333) {
  const ud = fs.mkdtempSync(path.join(os.tmpdir(), 'cdp-'));
  const p = spawn(findChrome(), ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${ud}`, '--no-first-run',
    '--no-default-browser-check', '--ignore-certificate-errors', '--hide-scrollbars', '--force-color-profile=srgb',
    '--font-render-hinting=none', 'about:blank'], { stdio: 'ignore' });
  let ws;
  for (let i = 0; i < 75; i++) {
    try { const t = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); const pg = t.find(x => x.type === 'page'); if (pg) { ws = pg.webSocketDebuggerUrl; break; } } catch { }
    await new Promise(r => setTimeout(r, 200));
  }
  if (!ws) { try { p.kill(); } catch { } throw new Error(`Não foi possível conectar ao Chromium headless na porta ${port}.`); }
  const sock = new WebSocket(ws); await new Promise(r => sock.onopen = r);
  let id = 0; const pend = new Map(); const listeners = [];
  sock.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); }
    else listeners.forEach(l => l(m));
  };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); sock.send(JSON.stringify({ id: i, method, params })); });
  const waitEvent = (name) => new Promise(r => { const l = m => { if (m.method === name) { listeners.splice(listeners.indexOf(l), 1); r(m.params); } }; listeners.push(l); });
  /* assina um evento para sempre (por exemplo, Runtime.exceptionThrown) */
  const on = (name, fn) => listeners.push(m => { if (m.method === name) fn(m.params); });
  /* avalia uma expressão na página e devolve o valor; erros de script viram exceção */
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  return { send, waitEvent, on, evaluate, close() { try { sock.close(); } catch { } try { p.kill(); } catch { } } };
}

export function findFfmpeg() {
  if (process.env.FFMPEG) return process.env.FFMPEG;
  const bin = path.resolve('.tools/imageio_ffmpeg/binaries');
  if (fs.existsSync(bin)) { const exe = fs.readdirSync(bin).find(f => f.startsWith('ffmpeg')); if (exe) return path.join(bin, exe); }
  return 'ffmpeg';
}
