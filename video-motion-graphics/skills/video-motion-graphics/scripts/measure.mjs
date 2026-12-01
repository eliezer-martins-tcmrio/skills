// Lista posições (CSS px na página, viewport 1440x900) de links, botões, cards e outros elementos dos snapshots,
// para posicionar câmera, cursor e destaques. Usa as cópias que o shoot.mjs grava em tmp/[pasta/].
//   node measure.mjs                          -> snapshots de tmp/
//   node measure.mjs meu-video a0-ficha       -> só os snapshots indicados de tmp/meu-video/
//   SELETOR='.card-pedido' node measure.mjs meu-video a0-ficha
import { fileURLToPath as __f } from 'node:url'; import __p from 'node:path'; process.chdir(__p.dirname(__f(import.meta.url)));
import { launch } from './cdp.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const [,, pasta = '', ...nomes] = process.argv;
const dir = path.join('tmp', pasta);
const files = nomes.length ? nomes : fs.readdirSync(dir).filter(f => f.endsWith('.html')).map(f => f.replace('.html', ''));
const sel = process.env.SELETOR || 'a,button,input,select,textarea,h1,h2,h3,.card,.badge,.alert,[role=tab]';
const c = await launch(9334); await c.send('Page.enable');
await c.send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
const js = `JSON.stringify([...document.querySelectorAll(${JSON.stringify(sel)})].map(e=>{const r=e.getBoundingClientRect();return [e.tagName,(e.innerText||'').trim().slice(0,30).replace(/\\s+/g,' '),Math.round(r.x),Math.round(r.y+scrollY),Math.round(r.width),Math.round(r.height)]}).filter(x=>x[5]>0&&x[3]>120))`;
for (const f of files){
  const load=c.waitEvent('Page.loadEventFired'); await c.send('Page.navigate',{url:pathToFileURL(path.resolve(dir,f+'.html')).href}); await load;
  await new Promise(r=>setTimeout(r,500));
  const {result}=await c.send('Runtime.evaluate',{expression:js}); console.log('==',f); JSON.parse(result.value).forEach(x=>console.log(x.join(' | ')));
}
c.close(); process.exit(0);
