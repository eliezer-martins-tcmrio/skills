// Narração dos vídeos: síntese das falas (com cache), durações para o roteiro e faixa de voz na linha do tempo.
// O vídeo <video>.html é narrado quando existe <video>-falas.js (window.FALAS e, opcional, window.PRONUNCIA).
//   node voz.mjs gerar <video>                        -> sintetiza as falas de <video>-falas.js que faltam e grava <video>-voz.js
//   node voz.mjs estimar <video>                      -> grava <video>-voz.js com durações estimadas, sem áudio (só para montar o roteiro)
//   node voz.mjs mixar <video> <sfx.json> <saida.wav> [legenda.vtt]
//                                                     -> faixa de voz mono nos tempos de window.SFX.voz e, se pedida, a legenda WebVTT
// A página do vídeo carrega <video>-falas.js (textos) e <video>-voz.js (durações) e calcula os tempos a partir delas.
//
// Motor (VOZ_MOTOR):
//   edge   padrão. Vozes neurais da Microsoft pelo serviço on-line do Edge, com o pacote Python edge-tts
//          (python -m pip install --target .tools/py edge-tts nesta pasta, PYTHONPATH apontando para ele, ou no Python do sistema).
//          Envia o texto das falas ao serviço: use só texto que possa sair da máquina.
//   azure  Serviço de Fala do Azure, com AZURE_SPEECH_KEY e AZURE_SPEECH_REGION. Mesmas vozes, uso licenciado.
//   sapi   Voz instalada no Windows (Configurações › Hora e idioma › Fala), sem rede.
// Voz (VOZ_NOME): padrão pt-BR-FranciscaNeural (edge e azure). No sapi, parte do nome da voz instalada (padrão: Maria).
// Velocidade (VOZ_VELOCIDADE): ajuste em %, padrão +0%. Python (PYTHON): padrão python no Windows e python3 nos outros.
import { fileURLToPath } from 'node:url'; import path from 'node:path'; import fs from 'node:fs'; import vm from 'node:vm';
import crypto from 'node:crypto'; import { execFileSync, spawnSync } from 'node:child_process';
process.chdir(path.dirname(fileURLToPath(import.meta.url)));
import { findFfmpeg } from './cdp.mjs';

const MOTOR = process.env.VOZ_MOTOR || 'edge';
const VOZ = process.env.VOZ_NOME || (MOTOR === 'sapi' ? 'Maria' : 'pt-BR-FranciscaNeural');
const VEL = process.env.VOZ_VELOCIDADE || '+0%';
const SR = 48000, CACHE = 'tmp/voz';
const [, , modo, video, ...resto] = process.argv;
if (!['gerar', 'estimar', 'mixar'].includes(modo) || !video) {
  console.error('uso: node voz.mjs gerar|estimar <video>  |  node voz.mjs mixar <video> <sfx.json> <saida.wav> [legenda.vtt]'); process.exit(1);
}

/* falas: lidas do mesmo arquivo que a página usa */
function lerFalas() {
  const arq = `${video}-falas.js`; if (!fs.existsSync(arq)) { console.error(`não achei ${arq}`); process.exit(1); }
  const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(arq, 'utf8'), ctx);
  return { falas: ctx.window.FALAS, pronuncia: ctx.window.PRONUNCIA || [] };
}
const { falas: FALAS, pronuncia: PRONUNCIA } = lerFalas();
const dita = tx => PRONUNCIA.reduce((s, [de, para]) => s.split(de).join(para), tx);
const chave = tx => crypto.createHash('sha1').update(JSON.stringify([MOTOR, VOZ, VEL, dita(tx)])).digest('hex').slice(0, 16);
const wavDe = tx => path.join(CACHE, chave(tx) + '.wav');
const estimar = tx => +(tx.length / 15 + 0.2).toFixed(2);
const FF = findFfmpeg();

/* WAV PCM 16 bits mono: duração e amostras */
function lerWav(f) {
  const b = fs.readFileSync(f); let p = 12, fmt, data;
  while (p < b.length - 8) { const id = b.toString('ascii', p, p + 4), n = b.readUInt32LE(p + 4); if (id === 'fmt ') fmt = p + 8; if (id === 'data') { data = [p + 8, n]; break; } p += 8 + n + (n & 1); }
  if (!fmt || !data || b.readUInt16LE(fmt + 2) !== 1 || b.readUInt32LE(fmt + 4) !== SR || b.readUInt16LE(fmt + 14) !== 16) throw new Error(`${f}: esperado WAV PCM 16 bits mono a ${SR} Hz`);
  const n = Math.floor(Math.min(data[1], b.length - data[0]) / 2), s = new Float32Array(n);
  for (let i = 0; i < n; i++) s[i] = b.readInt16LE(data[0] + i * 2) / 32768;
  return s;
}
function gravarWav(f, s) {
  const b = Buffer.alloc(44 + s.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + s.length * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(s.length * 2, 40);
  for (let i = 0; i < s.length; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(s[i] * 32767))), 44 + i * 2);
  fs.writeFileSync(f, b);
}
/* qualquer áudio -> WAV 48 kHz mono, sem o silêncio do começo e do fim */
const normalizar = (ent, sai) => execFileSync(FF, ['-y', '-loglevel', 'error', '-i', ent, '-af',
  'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse',
  '-ar', String(SR), '-ac', '1', '-c:a', 'pcm_s16le', sai]);

/* ---------- motores ---------- */
const xml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const MOTORES = {
  edge(tx, bruto) {
    const py = ['.tools/py'].map(p => path.resolve(p)).filter(p => fs.existsSync(p)); // nesta pasta; outros lugares pelo PYTHONPATH
    const env = { ...process.env, PYTHONPATH: [...py, process.env.PYTHONPATH].filter(Boolean).join(path.delimiter), PYTHONUTF8: '1' };
    // truststore: valida o TLS pelos certificados do Windows, como o navegador. Numa rede com inspeção de TLS, o
    // certifi do edge-tts não conhece a CA corporativa. Usa o pacote truststore, se houver, ou o que vem com o pip.
    const boot = 'import sys\ntry:\n import truststore\nexcept ImportError:\n try:\n  from pip._vendor import truststore\n except ImportError:\n  truststore = None\n' +
      'if truststore: truststore.inject_into_ssl()\nfrom edge_tts.util import main\nsys.argv[0] = "edge-tts"\nmain()';
    const r = spawnSync(process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), ['-c', boot, '--voice', VOZ, `--rate=${VEL}`, '--text', tx, '--write-media', bruto + '.mp3'], { env, encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`edge-tts falhou (${r.error?.message || r.stderr.trim().split('\n').pop()}). Instale com: python -m pip install --user edge-tts (ou --target .tools/py edge-tts nesta pasta)`);
    return bruto + '.mp3';
  },
  async azure(tx, bruto) {
    const key = process.env.AZURE_SPEECH_KEY, reg = process.env.AZURE_SPEECH_REGION;
    if (!key || !reg) throw new Error('defina AZURE_SPEECH_KEY e AZURE_SPEECH_REGION');
    const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="pt-BR"><voice name="${VOZ}"><prosody rate="${VEL}">${xml(tx)}</prosody></voice></speak>`;
    const r = await fetch(`https://${reg}.tts.speech.microsoft.com/cognitiveservices/v1`, { method: 'POST', body: ssml,
      headers: { 'Ocp-Apim-Subscription-Key': key, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'riff-48khz-16bit-mono-pcm', 'User-Agent': 'video-motion-graphics' } });
    if (!r.ok) throw new Error(`Azure respondeu ${r.status}: ${await r.text()}`);
    fs.writeFileSync(bruto + '.wav', Buffer.from(await r.arrayBuffer())); return bruto + '.wav';
  },
  sapi(tx, bruto) {
    if (process.platform !== 'win32') throw new Error('o motor sapi só existe no Windows');
    const ps = `Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer;
      $v = $s.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Name -like '*${VOZ.replace(/'/g, "''")}*' } | Select-Object -First 1;
      if (-not $v) { Write-Error 'voz não instalada: ${VOZ.replace(/'/g, "''")}'; exit 2 }
      $s.SelectVoice($v.VoiceInfo.Name); $s.Rate = [int]('${VEL}'.TrimEnd('%')) / 10;
      $f = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(${SR}, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono);
      $s.SetOutputToWaveFile('${path.resolve(bruto + '.wav').replace(/'/g, "''")}', $f); $s.Speak([Console]::In.ReadToEnd()); $s.Dispose()`;
    const r = spawnSync('powershell.exe', ['-NoProfile', '-Command', ps], { input: tx, encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`SAPI falhou: ${(r.stderr || '').trim()}`);
    return bruto + '.wav';
  },
};

/* ---------- gerar / estimar ---------- */
function gravarDuracoes(durs, estimada) {
  const VZ = { motor: estimada ? 'estimativa' : MOTOR, voz: estimada ? null : VOZ, velocidade: VEL, estimada,
    falas: Object.fromEntries(Object.entries(FALAS).map(([id, tx]) => [id, { texto: tx, dur: durs[id] }])) };
  fs.writeFileSync(`${video}-voz.js`, `/* Gerado por voz.mjs (não edite): duração em segundos de cada fala de ${video}-falas.js, já sem o silêncio das pontas.
   A página usa estas durações para montar a linha do tempo; uma fala com texto diferente do daqui é estimada. */
window.VOZ = ${JSON.stringify(VZ, null, 1)};\n`);
  const total = Object.values(durs).reduce((a, b) => a + b, 0);
  console.log(`${video}-voz.js: ${Object.keys(durs).length} falas, ${total.toFixed(1)} s de fala${estimada ? ' (estimativa)' : ''}`);
}
if (modo === 'estimar') {
  gravarDuracoes(Object.fromEntries(Object.entries(FALAS).map(([id, tx]) => [id, estimar(tx)])), true);
} else if (modo === 'gerar') {
  fs.mkdirSync(CACHE, { recursive: true });
  const durs = {};
  for (const [id, tx] of Object.entries(FALAS)) {
    const wav = wavDe(tx);
    if (!fs.existsSync(wav)) {
      const bruto = path.join(CACHE, chave(tx) + '-bruto');
      try { normalizar(await MOTORES[MOTOR](dita(tx), bruto), wav); }
      catch (e) { console.error(`fala "${id}": ${e.message}`); process.exit(1); }
      for (const ext of ['.mp3', '.wav']) fs.rmSync(bruto + ext, { force: true });
      console.log(`fala ${id} sintetizada (${MOTOR}, ${VOZ})`);
    }
    durs[id] = +(lerWav(wav).length / SR).toFixed(3);
  }
  gravarDuracoes(durs, false);
} else {
  /* mixar: coloca cada fala no instante que a página exportou em window.SFX.voz = [[id, t], ...] */
  const [sfxPath, saida, vtt] = resto;
  const S = JSON.parse(fs.readFileSync(sfxPath, 'utf8'));
  if (!S.voz || !S.music) { console.error(`${sfxPath} não tem window.SFX.voz`); process.exit(1); }
  const N = Math.round(S.music.duration * SR), out = new Float32Array(N), cues = [];
  for (const [id, t] of S.voz) {
    const tx = FALAS[id], wav = tx && wavDe(tx);
    if (!wav || !fs.existsSync(wav)) { console.error(`falta o áudio da fala "${id}": rode node voz.mjs gerar ${video}`); process.exit(1); }
    const s = lerWav(wav), i0 = Math.round(t * SR);
    for (let i = 0; i < s.length && i0 + i < N; i++) out[i0 + i] += s[i];
    cues.push([t, t + s.length / SR, tx]);
  }
  // nível da voz: RMS dos trechos falados em −18 dBFS (≈ −17 LUFS), sem compressão; picos raros passam por um limitador suave
  let soma = 0, n = 0; for (const x of out) if (Math.abs(x) > 0.02) { soma += x * x; n++; }
  const ganho = n ? 0.126 / Math.sqrt(soma / n) : 1;
  for (let i = 0; i < N; i++) { const y = out[i] * ganho; out[i] = Math.abs(y) < 0.9 ? y : Math.sign(y) * (0.9 + 0.09 * Math.tanh((Math.abs(y) - 0.9) / 0.09)); }
  gravarWav(saida, out); console.log(`voz -> ${saida} (ganho ${(20 * Math.log10(ganho)).toFixed(1)} dB)`);
  if (vtt) {
    const hms = x => { const ms = Math.round(x * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`; };
    // falas longas viram blocos de até ~2 linhas, quebrados de preferência na pontuação e cronometrados pela posição no texto
    const MAX = 84, blocos = tx => {
      const k = Math.ceil(tx.length / MAX); if (k < 2) return [tx];
      const cortes = [0];                          // k blocos de tamanho parecido, sem sobras de uma palavra só
      for (let i = 1; i < k; i++) {
        const alvo = tx.length * i / k; let melhor = -1, nota = Infinity;
        for (let j = cortes[i - 1] + 1; j < tx.length; j++) {
          if (tx[j - 1] !== ' ' || j - cortes[i - 1] > MAX + 2 || tx.length - j > MAX * (k - i) + 2) continue;
          const n = Math.abs(j - alvo) - (/[,.;:?!]/.test(tx[j - 2]) ? 15 : 0);
          if (n < nota) { nota = n; melhor = j; }
        }
        cortes.push(melhor);
      }
      return cortes.map((c, i) => tx.slice(c, cortes[i + 1] ?? tx.length));
    };
    const linhas = []; for (const [a, b, tx] of cues) {
      let pos = 0; for (const bl of blocos(tx)) { const ini = a + (b - a) * pos / tx.length; pos += bl.length; linhas.push([ini, a + (b - a) * pos / tx.length, bl.trim()]); }
    }
    fs.writeFileSync(vtt, 'WEBVTT\n\n' + linhas.map(([a, b, tx], i) => `${i + 1}\n${hms(a)} --> ${hms(b)}\n${tx}\n`).join('\n'));
    console.log('legenda ->', vtt);
  }
}
