// Renderiza os snapshots de captures/[pasta/]*.html em PNG 2x (shots/[pasta/]), na largura de 1440 px CSS.
//   node shoot.mjs                 -> captures/*.html em shots/
//   node shoot.mjs meu-video       -> captures/meu-video/*.html em shots/meu-video/
// Se shots/<pasta>/recortes.json existir, as capturas listadas nele viram só os recortes indicados, para não
// versionar páginas inteiras muito longas: { "captura": { "saida": [y, altura] } }, com y negativo contado do fim
// da página; uma captura com {} não gera imagem.
import { fileURLToPath as __f } from 'node:url'; import __p from 'node:path'; process.chdir(__p.dirname(__f(import.meta.url)));
import { launch } from './cdp.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const [,, pasta = ''] = process.argv;
const W = 1440, H = 900, DSF = 2; // 2x: as telas aguentam o zoom da câmera
const src = path.join('captures', pasta), dst = path.join('shots', pasta), tmp = path.join('tmp', pasta);
const recFile = path.join(dst, 'recortes.json'), recortes = fs.existsSync(recFile) ? JSON.parse(fs.readFileSync(recFile, 'utf8')) : {};
const c = await launch(); await c.send('Page.enable');
await c.send('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:DSF,mobile:false});
fs.mkdirSync(dst,{recursive:true}); fs.mkdirSync(tmp,{recursive:true});
for (const f of fs.readdirSync(src).filter(f=>f.endsWith('.html'))){
  const nome=f.replace('.html','');
  let html=fs.readFileSync(path.resolve(src,f),'utf8');
  // @import só vale no topo da folha: garante que todos fiquem lá antes das regras embutidas.
  html=html.replace(/<style>([\s\S]*?)<\/style>/,(m,css)=>{const imps=css.match(/@import url\("[^"]+"\);\n?/g)||[];return '<style>'+imps.join('')+imps.reduce((a,i)=>a.replace(i,''),css)+'</style>';});
  fs.writeFileSync(path.resolve(tmp,f),html);
  const load=c.waitEvent('Page.loadEventFired');
  await c.send('Page.navigate',{url:pathToFileURL(path.resolve(tmp,f)).href}); await load;
  await new Promise(r=>setTimeout(r,800));
  const {cssContentSize}=await c.send('Page.getLayoutMetrics');
  const h=Math.max(H, Math.ceil(cssContentSize.height));
  const partes=recortes[nome]?Object.entries(recortes[nome]).map(([n,[y,a]])=>[n,y<0?h+y:y,a]):[[nome,0,h]];
  for (const [saida,y,a] of partes){
    const {data}=await c.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y,width:W,height:a,scale:1}});
    fs.writeFileSync(path.join(dst,saida+'.png'),Buffer.from(data,'base64')); console.log(`${f} -> ${saida}.png (y ${y}, ${a} de ${h})`);
  }
}
c.close(); process.exit(0);
