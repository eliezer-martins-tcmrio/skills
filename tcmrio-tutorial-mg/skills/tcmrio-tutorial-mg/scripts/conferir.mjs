// Confere o MP4 gerado: formato, duração, áudio, volume e legenda. Usa só o ffmpeg (não precisa do ffprobe).
//   node conferir.mjs saida/meu-video.mp4            -> confere o arquivo
//   node conferir.mjs saida/meu-video.mp4 47.5       -> também confere a duração esperada, em segundos (tolerância 0,2 s)
// Sai com código 1 se algo estiver fora do padrão dos vídeos deste motor.
import { spawnSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const [, , arq, esperada] = process.argv;
if (!arq || !fs.existsSync(arq)) { console.error('uso: node conferir.mjs <video.mp4> [duração esperada em s]'); process.exit(1); }
const cwd = process.cwd(); process.chdir(here);
const { findFfmpeg } = await import('./cdp.mjs'); const FF = findFfmpeg();
process.chdir(cwd);

let erros = 0;
const ok = (o, d) => console.log(`  ok     ${o}: ${d}`);
const erro = (o, d) => { erros++; console.log(`  ERRO   ${o}: ${d}`); };

const sp = spawnSync(FF, ['-hide_banner', '-i', arq], { encoding: 'utf8' });
if (sp.error) { console.error(`ffmpeg não encontrado (${FF}): rode "python -m pip install --target .tools imageio-ffmpeg" na pasta dos scripts, ou defina FFMPEG.`); process.exit(1); }
const info = sp.stderr || '';
const dur = (([, h, m, s]) => h ? +h * 3600 + +m * 60 + +s : NaN)(info.match(/Duration: (\d+):(\d+):([\d.]+)/) || []);
const vid = info.match(/Stream #\S+.*Video: (\w+).*?, (\w+)\(?.*?, (\d+)x(\d+).*?, ([\d.]+) fps/);
const aud = info.match(/Stream #\S+.*Audio: (\w+).*?, (\d+) Hz, (\w+)/);
const mb = fs.statSync(arq).size / 1048576;

console.log(`\n${arq} (${mb.toFixed(1)} MB)`);
if (!vid) erro('vídeo', 'nenhuma faixa de vídeo');
else {
  const [, codec, pix, w, h, fps] = vid;
  codec === 'h264' && pix.startsWith('yuv420p') ? ok('codificação', `${codec}, ${pix}`) : erro('codificação', `${codec}, ${pix} (esperado h264, yuv420p)`);
  w === '1920' && h === '1080' ? ok('tamanho', `${w}×${h}`) : erro('tamanho', `${w}×${h} (esperado 1920×1080)`);
  Math.abs(+fps - 30) < .01 ? ok('quadros', `${fps} fps`) : erro('quadros', `${fps} fps (esperado 30)`);
}
if (!aud) erro('áudio', 'nenhuma faixa de áudio');
else {
  const [, codec, hz, ch] = aud;
  codec === 'aac' && hz === '48000' && ch === 'stereo' ? ok('áudio', `${codec}, ${hz} Hz, ${ch}`) : erro('áudio', `${codec}, ${hz} Hz, ${ch} (esperado aac, 48000 Hz, estéreo)`);
}
if (esperada) Math.abs(dur - +esperada) <= .2 ? ok('duração', `${dur.toFixed(2)} s`) : erro('duração', `${dur.toFixed(2)} s (esperado ${(+esperada).toFixed(2)} s; as pausas de leitura somam tempo)`);
else ok('duração', `${dur.toFixed(2)} s`);

if (aud) {
  const lu = spawnSync(FF, ['-hide_banner', '-nostats', '-i', arq, '-map', '0:a', '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr || '';
  const I = [...lu.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop()?.[1];
  const tp = [...lu.matchAll(/Peak:\s+(-?[\d.]+) dBFS/g)].pop()?.[1];
  if (I === undefined) erro('volume', 'não consegui medir');
  else +I >= -16.5 && +I <= -13.5 ? ok('volume', `${I} LUFS integrado${tp ? `, pico ${tp} dBFS` : ''}`) : erro('volume', `${I} LUFS (esperado entre −16 e −14)`);
}

const vtt = arq.replace(/\.mp4$/i, '.vtt');
if (fs.existsSync(vtt)) {
  const tx = fs.readFileSync(vtt, 'utf8');
  const t = s => s.split(':').reduce((a, x) => a * 60 + +x, 0);
  const cues = [...tx.matchAll(/([\d:.]+) --> ([\d:.]+)\r?\n([^\r\n]+(?:\r?\n[^\r\n]+)*)/g)].map(m => ({ a: t(m[1]), b: t(m[2]), txt: m[3] }));
  const longas = cues.filter(c => c.txt.replace(/\s+/g, ' ').length > 84);
  const fora = cues.filter(c => c.b > dur + .05);
  if (!tx.startsWith('WEBVTT') || !cues.length) erro('legenda', `${vtt} sem blocos válidos`);
  else if (fora.length) erro('legenda', `${fora.length} bloco(s) terminam depois do fim do vídeo (fala cortada?)`);
  else ok('legenda', `${cues.length} blocos, de ${cues[0].a.toFixed(1)} a ${cues.at(-1).b.toFixed(1)} s${longas.length ? `; ${longas.length} com mais de 84 caracteres` : ''}`);
}

console.log(erros ? `\n${erros} item(ns) fora do padrão.` : '\nDentro do padrão.');
process.exit(erros ? 1 : 0);
