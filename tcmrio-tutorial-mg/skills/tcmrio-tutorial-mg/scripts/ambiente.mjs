// Confere o ambiente antes do primeiro vídeo: Node, Chromium, ffmpeg, fontes e logos e, para vídeos narrados, o
// motor de voz. Não grava nada e não envia texto a nenhum serviço.
//   node ambiente.mjs             -> confere tudo; a narração é opcional (aviso, não erro)
//   node ambiente.mjs --narrado   -> a narração também é obrigatória
// Sai com código 1 se faltar algo obrigatório, e diz como resolver.
import { spawnSync } from 'node:child_process'; import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
import { findChrome, findFfmpeg, launch } from './cdp.mjs';
process.chdir(path.dirname(fileURLToPath(import.meta.url)));
const narradoObrigatorio = process.argv.includes('--narrado');

let erros = 0, avisos = 0;
const ok = (o, d) => console.log(`  ok     ${o}${d ? ` — ${d}` : ''}`);
const falta = (o, d) => { erros++; console.log(`  FALTA  ${o} — ${d}`); };
const aviso = (o, d) => { avisos++; console.log(`  aviso  ${o} — ${d}`); };

console.log('\nNode, navegador e ffmpeg');
const major = +process.versions.node.split('.')[0];
if (major >= 22 && typeof WebSocket === 'function' && typeof fetch === 'function') ok('Node', process.versions.node);
else falta('Node', `versão ${process.versions.node}; precisa da 22 ou mais nova (traz fetch e WebSocket). Baixe em https://nodejs.org`);

let chrome;
try { chrome = findChrome(); ok('Chromium', chrome); } catch (e) { falta('Chromium', e.message); }
if (chrome && major >= 22) {
  try {
    const b = await launch(9339);
    const ua = await b.evaluate('navigator.userAgent'); b.close();
    ok('Chromium headless', (ua.match(/(?:HeadlessChrome|Chrome|Edg)\/[\d.]+/) || [ua])[0]);
  } catch (e) { falta('Chromium headless', `não abriu (${e.message}). Feche outras instâncias de teste ou defina CHROME com outro navegador.`); }
}

const ff = findFfmpeg();
const r = spawnSync(ff, ['-hide_banner', '-version'], { encoding: 'utf8' });
if (r.status !== 0) {
  falta('ffmpeg', `não encontrado (${ff}). Instale no PATH (winget install Gyan.FFmpeg, brew install ffmpeg, apt install ffmpeg), ou rode nesta pasta: python -m pip install --target .tools imageio-ffmpeg — ou defina FFMPEG.`);
} else {
  ok('ffmpeg', `${r.stdout.split('\n')[0].replace(/ Copyright.*/, '')} (${ff})`);
  const enc = spawnSync(ff, ['-hide_banner', '-encoders'], { encoding: 'utf8' }).stdout || '';
  const fil = spawnSync(ff, ['-hide_banner', '-filters'], { encoding: 'utf8' }).stdout || '';
  const semEnc = ['libx264', 'aac'].filter(x => !new RegExp(`\\s${x}\\s`).test(enc));
  const semFil = ['loudnorm', 'sidechaincompress', 'alimiter', 'ebur128'].filter(x => !new RegExp(`\\s${x}\\s`).test(fil));
  if (semEnc.length || semFil.length) falta('ffmpeg completo', `faltam ${[...semEnc, ...semFil].join(', ')}. Use o ffmpeg do imageio-ffmpeg ou uma build "full".`);
  else ok('ffmpeg completo', 'libx264, aac, loudnorm, sidechaincompress, alimiter, ebur128');
}

// Na pasta scripts/ da skill instalada, motion.css, fontes e logos ficam em ../assets/.
const naSkill = !fs.existsSync('motion.css') && fs.existsSync('../SKILL.md') && fs.existsSync('../assets/motion.css');
const A = naSkill ? '../assets/' : '', css = A + 'motion.css';
console.log(naSkill ? '\nArquivos da skill' : '\nArquivos desta pasta');
for (const f of ['engine.js', 'build.mjs', 'render.mjs', 'synth.mjs']) if (!fs.existsSync(f)) falta(f, 'não está aqui; copie os scripts da skill para esta pasta.');
if (!fs.existsSync(css)) falta('motion.css', 'não está aqui; copie o assets/motion.css da skill para esta pasta.');
else {
  const fontes = [...fs.readFileSync(css, 'utf8').matchAll(/url\(([^)]+)\)/g)].map(m => A + m[1].replace(/['"]/g, ''));
  const sem = fontes.filter(f => !fs.existsSync(f));
  if (sem.length) falta('fontes do motion.css', `não achei ${sem.join(', ')}. Copie a pasta fonts/ da skill. Sem elas, o vídeo sai com outra fonte, sem erro.`);
  else ok('fontes do motion.css', `${fontes.length} arquivos`);
}
if (fs.existsSync('engine.js')) {
  const padrao = (fs.readFileSync('engine.js', 'utf8').match(/const MARCA_PADRAO=[\s\S]*?\n}};/) || [''])[0];
  const logos = [...padrao.matchAll(/'([^']+\.(?:png|svg|jpg|webp))'/g)].map(m => m[1]);
  const sem = logos.filter(f => !fs.existsSync(A + f));
  if (sem.length) aviso('logos padrão', `não achei ${sem.join(', ')}. Copie a pasta brand/ da skill, ou passe marca.logos em cada roteiro.`);
  else if (logos.length) ok('logos padrão', logos.join(', '));
}
const paginas = fs.readdirSync('.').filter(f => f.endsWith('.html') && fs.readFileSync(f, 'utf8').includes('startVideo('));
for (const p of paginas) {
  const html = fs.readFileSync(p, 'utf8');
  const imgs = [...new Set([...html.matchAll(/['"]((?:shots|brand)\/[^'"]+\.(?:png|svg|jpg|webp))['"]/g)].map(m => m[1]))];
  const sh = (html.match(/const SH\s*=\s*'([^']+)'/) || [])[1];
  if (sh) imgs.push(...[...html.matchAll(/SH\s*\+\s*'([^']+)'/g)].map(m => sh + m[1]));
  const sem = imgs.filter(f => !fs.existsSync(f));
  if (sem.length) aviso(p, `imagens que não existem: ${sem.slice(0, 6).join(', ')}${sem.length > 6 ? '...' : ''}. Capture as telas antes do build.`);
  else ok(p, `${imgs.length} imagens encontradas`);
}
if (!paginas.length && !naSkill) console.log('  (nenhuma página de vídeo nesta pasta ainda)');

console.log('\nNarração (só para vídeos narrados)');
const sobreVoz = narradoObrigatorio ? falta : aviso;
const motor = process.env.VOZ_MOTOR || 'edge';
if (motor === 'edge') {
  const py = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
  const extra = ['.tools/py'].map(p => path.resolve(p)).filter(p => fs.existsSync(p));
  const env = { ...process.env, PYTHONPATH: [...extra, process.env.PYTHONPATH].filter(Boolean).join(path.delimiter) };
  const v = spawnSync(py, ['-c', 'import edge_tts,sys;print(edge_tts.__version__ if hasattr(edge_tts,"__version__") else "?", sys.version.split()[0])'], { env, encoding: 'utf8' });
  if (v.error) sobreVoz('Python', `não encontrado (${py}). Instale o Python 3 ou defina PYTHON.`);
  else if (v.status !== 0) sobreVoz('edge-tts', 'não instalado. Rode: python -m pip install --user edge-tts (ou, nesta pasta, --target .tools/py edge-tts)');
  else ok('edge-tts', `versão ${v.stdout.trim().split(' ')[0]}, Python ${v.stdout.trim().split(' ')[1]}. A rede só é testada na primeira síntese.`);
} else if (motor === 'azure') {
  if (process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION) ok('Azure Speech', `região ${process.env.AZURE_SPEECH_REGION}`);
  else sobreVoz('Azure Speech', 'defina AZURE_SPEECH_KEY e AZURE_SPEECH_REGION.');
} else if (motor === 'sapi') {
  if (process.platform !== 'win32') sobreVoz('SAPI', 'só existe no Windows.');
  else {
    const ps = 'Add-Type -AssemblyName System.Speech; (New-Object System.Speech.Synthesis.SpeechSynthesizer).GetInstalledVoices() | % { $_.VoiceInfo.Name + "|" + $_.VoiceInfo.Culture }';
    const s = spawnSync('powershell.exe', ['-NoProfile', '-Command', ps], { encoding: 'utf8' });
    const pt = (s.stdout || '').split(/\r?\n/).filter(l => /\|pt-BR/i.test(l)).map(l => l.split('|')[0]);
    if (pt.length) ok('SAPI', `vozes em pt-BR: ${pt.join(', ')}`);
    else sobreVoz('SAPI', 'nenhuma voz em pt-BR. Instale em Configurações › Hora e idioma › Fala.');
  }
} else sobreVoz('VOZ_MOTOR', `valor desconhecido: ${motor} (use edge, azure ou sapi).`);

console.log(`\n${erros ? `${erros} problema(s) a resolver` : 'Tudo certo para gerar vídeos'}${avisos ? `, ${avisos} aviso(s)` : ''}.`);
process.exit(erros ? 1 : 0);
