// Gera os vídeos finais: falas (se houver) -> SFX da timeline -> trilha -> mixagem -> quadros -> MP4.
//   node build.mjs                    -> todos os vídeos desta pasta (cada .html que chama startVideo)
//   node build.mjs exemplo            -> só exemplo.html
//   node build.mjs exemplo saida.mp4  -> um vídeo, com outro caminho de saída (relativo a quem chamou)
// Saída padrão: o caminho em videos.json ({ "exemplo": "../../docs/videos/exemplo.mp4" }, relativo a esta pasta),
// senão saida/<nome>.mp4. O vídeo é narrado quando existe <nome>-falas.js; a legenda .vtt sai ao lado do MP4.
import { execFileSync } from 'node:child_process'; import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
import { findFfmpeg } from './cdp.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const custom = args.find(a => a.endsWith('.mp4')), customAbs = custom && path.resolve(custom);
const names = args.filter(a => a !== custom).map(a => a.replace(/\.html$/, ''));
process.chdir(here);
const paginas = fs.readdirSync('.').filter(f => f.endsWith('.html') && fs.readFileSync(f, 'utf8').includes('startVideo(')).map(f => f.slice(0, -5));
const todo = names.length ? names : paginas;
if (!todo.length) { console.error('nenhuma página de vídeo (um .html que chama startVideo) nesta pasta'); process.exit(1); }
for (const n of todo) if (!paginas.includes(n)) { console.error(`vídeo desconhecido: ${n} (páginas: ${paginas.join(' | ') || 'nenhuma'})`); process.exit(1); }
if (custom && todo.length !== 1) { console.error('o caminho de saída só vale para um vídeo por vez'); process.exit(1); }
const cfg = fs.existsSync('videos.json') ? JSON.parse(fs.readFileSync('videos.json', 'utf8')) : {};
const outOf = n => customAbs || path.resolve(cfg[n] || `saida/${n}.mp4`);
const FF = findFfmpeg();
const run = (cmd, a) => execFileSync(cmd, a, { stdio: 'inherit' });
fs.mkdirSync('tmp', { recursive: true });

for (const n of todo) {
  const page = `${n}.html`, out = outOf(n), tmp = f => `tmp/${n}-${f}`, narrado = fs.existsSync(`${n}-falas.js`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  console.log(`\n=== ${n}${narrado ? ' (narrado)' : ''} -> ${out}`);
  // narração: sintetiza as falas novas antes de tudo, porque a duração delas define a linha do tempo da página
  if (narrado) run('node', ['voz.mjs', 'gerar', n]);
  run('node', ['render.mjs', 'sfx', tmp('sfx.json'), page]);
  run('node', ['synth.mjs', tmp('sfx.json'), tmp('music.wav')]);
  run(FF, ['-y', '-loglevel', 'error', '-i', tmp('music.wav'), '-af', 'loudnorm=I=-15:TP=-1.2:LRA=9', '-ar', '48000', tmp('music_norm.wav')]);
  let audio = tmp('music_norm.wav');
  if (narrado) {
    // voz nos tempos da página; a trilha fica 10 dB abaixo e ainda abaixa sob a voz (sidechain)
    run('node', ['voz.mjs', 'mixar', n, tmp('sfx.json'), tmp('voz.wav'), out.replace(/\.mp4$/, '.vtt')]);
    run(FF, ['-y', '-loglevel', 'error', '-i', tmp('music_norm.wav'), '-i', tmp('voz.wav'), '-filter_complex',
      '[1:a]pan=stereo|c0=c0|c1=c0,asplit=2[v][sc];[0:a]volume=-10dB[m];' +
      '[m][sc]sidechaincompress=threshold=0.02:ratio=2:attack=30:release=500[md];' +
      '[v][md]amix=inputs=2:duration=first:normalize=0,volume=1.5dB,alimiter=limit=0.89:level=false[a]',
      '-map', '[a]', '-ar', '48000', tmp('audio.wav')]);
    audio = tmp('audio.wav');
  }
  run('node', ['render.mjs', 'video', tmp('raw.mp4'), '30', page]);
  // O pipe MJPEG sai em faixa completa (yuvj420p); converte para yuv420p/BT.709 padrão ao juntar o áudio.
  run(FF, ['-y', '-loglevel', 'error', '-i', tmp('raw.mp4'), '-i', audio, '-map', '0:v', '-map', '1:a',
    '-vf', 'scale=in_range=pc:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-profile:v', 'high',
    '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out]);
  console.log('vídeo final ->', out);
}
