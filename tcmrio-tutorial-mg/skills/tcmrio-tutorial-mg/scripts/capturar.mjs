// Captura telas direto do sistema no ar (páginas sem login, ou um ambiente de testes aberto) e mede os elementos que o
// roteiro vai destacar. Para páginas com login, use snap.js + server.mjs + shoot.mjs.
//   node capturar.mjs capturas.json
// Configuração (caminho relativo a esta pasta ou absoluto):
// {
//   "base": "http://localhost:5000",          // prefixo das URLs relativas; um caminho de pasta vira file://
//   "pasta": "shots/meu-video",                // onde gravar os PNGs (relativo a esta pasta)
//   "esconder": [".selo-ambiente"],            // seletores escondidos em todas as páginas (opcional)
//   "trocas": [["Nome Real", "Pessoa de Exemplo"]], // textos trocados antes da captura (opcional)
//   "paginas": [
//     { "url": "/pedidos",
//       "acoes": ["document.querySelector('#novo').click()"], // expressões JS rodadas antes da captura (opcional)
//       "esperar": 400,                         // ms de espera depois das ações (opcional)
//       "recortes": { "p0-lista": [0, 900], "p1-rodape": ["#rodape", "#rodape"] },
//       "medir": { "botao": "button", "linha": "table tbody tr" } }
//   ]
// }
// Cada recorte vai do topo do primeiro seletor (ou 0) ao fim do segundo seletor (ou com a altura dada em número), na
// largura de 1440 px CSS, em escala 2x. As medidas (px CSS dentro de cada recorte: [x, y, largura, altura]) vão para
// tmp/medidas-<nome da configuração>.json e para o console: são as coordenadas que o roteiro usa.
import { fileURLToPath, pathToFileURL } from 'node:url'; import path from 'node:path'; import fs from 'node:fs';
const cfgArg = process.argv[2];
if (!cfgArg) { console.error('uso: node capturar.mjs <capturas.json>'); process.exit(1); }
const cfgPath = path.resolve(cfgArg);
process.chdir(path.dirname(fileURLToPath(import.meta.url)));
import { launch } from './cdp.mjs';
const CFG = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
const W = 1440, H = 900, DSF = 2, dst = CFG.pasta || 'shots';
const urlDe = u => {
  if (/^(https?|file):/.test(u)) return u;
  const base = CFG.base || '.';
  if (/^https?:/.test(base)) return base.replace(/\/$/, '') + (u.startsWith('/') ? u : '/' + u);
  return pathToFileURL(path.resolve(path.dirname(cfgPath), base, u)).href; // arquivos locais, relativos à configuração
};

const c = await launch(9337 + Math.floor(Math.random() * 200)); await c.send('Page.enable'); await c.send('Runtime.enable');
await c.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DSF, mobile: false });
fs.mkdirSync(dst, { recursive: true }); fs.mkdirSync('tmp', { recursive: true });
const medidas = {};
for (const pg of CFG.paginas) {
  const url = urlDe(pg.url), load = c.waitEvent('Page.loadEventFired');
  await c.send('Page.navigate', { url }); await load;
  const esconder = [...(CFG.esconder || []), ...(pg.esconder || [])];
  if (esconder.length) await c.evaluate(`document.head.insertAdjacentHTML('beforeend', ${JSON.stringify(`<style>${esconder.join(',')}{display:none!important}</style>`)}), 1`);
  for (const a of pg.acoes || []) await c.evaluate(`(async () => { ${a.includes('return') || a.includes(';') ? a : 'return ' + a} })().then(() => 1)`);
  const trocas = [...(CFG.trocas || []), ...(pg.trocas || [])];
  if (trocas.length) await c.evaluate(`(() => { const T = ${JSON.stringify(trocas)};
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { let v = n.nodeValue; for (const [de, para] of T) v = v.split(de).join(para); if (v !== n.nodeValue) n.nodeValue = v; }
    document.querySelectorAll('input,textarea').forEach(i => { let v = i.value; for (const [de, para] of T) v = v.split(de).join(para); i.value = v; });
    return 1; })()`);
  await c.evaluate(`Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode().catch(() => {}))]).then(() => 1)`);
  await new Promise(r => setTimeout(r, pg.esperar ?? 400));
  for (const [saida, [ini, fim]] of Object.entries(pg.recortes || { [path.basename(new URL(url).pathname, '.html') || 'pagina']: [0, H] })) {
    const box = await c.evaluate(`(() => {
      const q = s => { const e = document.querySelector(s); if (!e) throw new Error('seletor não encontrado: ' + s); return e.getBoundingClientRect(); };
      const ini = ${JSON.stringify(ini)}, fim = ${JSON.stringify(fim)};
      const y = Math.round(ini === 0 ? 0 : q(ini).top + scrollY);
      const h = Math.min(typeof fim === 'number' ? fim : Math.round(q(fim).bottom + scrollY - y), document.documentElement.scrollHeight - y);
      const el = {}; const M = ${JSON.stringify(pg.medir || {})};
      for (const [n, s] of Object.entries(M)) document.querySelectorAll(s).forEach((e, i) => {
        const r = e.getBoundingClientRect(), t = r.top + scrollY - y;
        if (r.width && t >= -2 && t + r.height <= h + 2) el[n + i] = [Math.round(r.left), Math.round(t), Math.round(r.width), Math.round(r.height)];
      });
      return { y, h, el };
    })()`);
    const { data } = await c.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: box.y, width: W, height: box.h, scale: 1 } });
    fs.writeFileSync(path.join(dst, saida + '.png'), Buffer.from(data, 'base64'));
    medidas[saida] = { url: pg.url, H: box.h, el: box.el };
    console.log(`${pg.url} -> ${path.join(dst, saida)}.png (y ${box.y}, altura ${box.h})`);
    for (const [n, r] of Object.entries(box.el)) console.log(`    ${n}: [${r.join(', ')}]`);
  }
}
const mf = `tmp/medidas-${path.basename(cfgPath, '.json')}.json`;
fs.writeFileSync(mf, JSON.stringify(medidas, null, 1));
console.log('medidas ->', path.resolve(mf));
c.close(); process.exit(0);
