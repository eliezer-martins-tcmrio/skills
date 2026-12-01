// Renderiza uma página de vídeo (que chama startVideo) quadro a quadro no Chromium headless.
//   node render.mjs stills 1.5,8,20 pagina.html        -> stills/<pagina>/t<seg>.jpg (revisão rápida; tempos do vídeo final)
//   node render.mjs sfx saida.json pagina.html          -> exporta window.SFX (tempos dos efeitos, falas e forma da trilha)
//   node render.mjs video saida.mp4 [fps] pagina.html   -> vídeo sem áudio (H.264), 30 fps por padrão
// Caminhos de saída são relativos a quem chamou; a página, relativa a esta pasta (ou absoluta).
import { launch, findFfmpeg } from './cdp.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
const args = process.argv.slice(2), page = args.find(a => a.endsWith('.html'));
const [mode, arg, fpsArg = '30'] = args.filter(a => a !== page);
if (!page || !['stills', 'sfx', 'video'].includes(mode) || !arg) {
  console.error('uso: node render.mjs stills <t1,t2,...> <pagina.html> | sfx <saida.json> <pagina.html> | video <saida.mp4> [fps] <pagina.html>'); process.exit(1);
}
const out = mode === 'stills' ? null : path.resolve(arg);
process.chdir(path.dirname(fileURLToPath(import.meta.url)));
const c = await launch(9335 + Math.floor(Math.random() * 200)); await c.send('Page.enable'); await c.send('Runtime.enable');
// erros de script da página aparecem no console de quem chamou
const erros = []; c.on('Runtime.exceptionThrown', p => erros.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text));
await c.send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
const load = c.waitEvent('Page.loadEventFired');
await c.send('Page.navigate', { url: pathToFileURL(path.resolve(page)).href + '?render' }); await load;
const ok = await c.evaluate('typeof window.render === "function" && !!window.ready');
if (!ok) { console.error(`a página ${page} não chamou startVideo (ou deu erro antes):\n${erros.join('\n') || '(sem detalhes)'}`); c.close(); process.exit(1); }
await c.evaluate('window.ready.then(()=>1)');
if (erros.length) console.warn('erros de script na página:\n' + erros.join('\n'));
const avisos = await c.evaluate('window.AVISOS||[]');
if (avisos.length) console.warn(`avisos do roteiro (${page}):\n  - ` + avisos.join('\n  - '));
if (mode === 'sfx') { fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, await c.evaluate('JSON.stringify(window.SFX)')); console.log('sfx ->', out); c.close(); process.exit(0); }
const frame = async (t, fmt = 'jpeg') => {
  await c.evaluate(`(render(${t}), new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))))`);
  const { data } = await c.send('Page.captureScreenshot', { format: fmt, quality: fmt === 'jpeg' ? 95 : undefined }); return Buffer.from(data, 'base64');
};
if (mode === 'stills') {
  const dir = path.join('stills', path.basename(page, '.html'));
  fs.mkdirSync(dir, { recursive: true });
  for (const t of arg.split(',')) { const f = path.join(dir, `t${t}.jpg`); fs.writeFileSync(f, await frame(+t)); console.log('still', path.resolve(f)); }
} else {
  const fps = +fpsArg, dur = await c.evaluate('window.DURATION'), n = Math.round(dur * fps);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const ff = spawn(findFfmpeg(), ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264',
    '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', out], { stdio: ['pipe', 'ignore', 'inherit'] });
  const fechou = new Promise(r => ff.on('close', r));
  for (let i = 0; i < n; i++) {
    const buf = await frame(i / fps);
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 150 === 0) console.log(`quadro ${i}/${n}`);
  }
  ff.stdin.end(); const code = await fechou;
  if (code !== 0) { console.error(`ffmpeg terminou com código ${code}`); c.close(); process.exit(1); }
  console.log('ok', out, `(${n} quadros, ${dur.toFixed(2)} s)`);
}
c.close(); process.exit(0);
