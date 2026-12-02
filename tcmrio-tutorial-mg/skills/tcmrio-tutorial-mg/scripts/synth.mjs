// Trilha original sintetizada em código: 120 BPM, Am–F–C–G, com efeitos de interface na batida. Sem amostras nem bibliotecas.
//   node synth.mjs sfx.json saida.wav
// O JSON vem da página do vídeo (window.SFX, exportado por render.mjs sfx): tempos dos efeitos e, em "music", a forma da
// trilha. O motor (engine.js) já preenche padrões razoáveis; o roteiro só sobrescreve o que quiser.
import fs from 'node:fs';
const [,, sfxPath = 'sfx.json', out = 'music.wav'] = process.argv;
const SFX = JSON.parse(fs.readFileSync(sfxPath, 'utf8'));
/* forma da trilha; estes padrões só valem se o JSON não trouxer o campo */
if (SFX.hit == null) { console.error('sfx.json sem "hit" (a batida final do encerramento)'); process.exit(1); }
const M = Object.assign({
  duration: 39,                        // duração total (s)
  breaths: [[16.0, 16.5]],             // pausas de bumbo e baixo antes de um momento de destaque
  hatsFrom: 6.0, doubleHatsFrom: 18.0, clapsFrom: 8.0, // null: a camada não entra
  kick: 1,                             // ganho do bumbo do groove (menor sob narração)
  crashes: [[4.0, 1.1], [18.0, 0.8], [27.0, 0.8]],     // [tempo, ganho]
  risers: [[2.0, 4.0, 1], [33.0, 35.0, 1.2], [15.5, 16.5, 0.6]], // [início, fim, ganho]
}, SFX.music || {});
const SR = 48000, DUR = M.duration, N = SR * DUR, BEAT = 0.5;
const L = new Float32Array(N), R = new Float32Array(N);       // dry bus
const RV = new Float32Array(N);                                // reverb send (mono)
const DL = new Float32Array(N);                                // delay send (mono)
const SC = new Float32Array(N);                                // sidechain gain
// A bateria entra no fim da abertura (drumsOn, 4 s por padrão; mais tarde se a abertura tiver pausa de leitura) e para
// 1 s antes do impacto final. A grade de acordes (um por compasso de 2 s) se alinha a essa entrada.
const HIT = SFX.hit, DRUMS_ON = M.drumsOn ?? 4.0, DRUMS_OFF = HIT, GROOVE_END = HIT - 1;
const inBreath = t => M.breaths.some(([a, b]) => t >= a && t < b);

/* ---------- utils ---------- */
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
let seed = 12345; const noise = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x3fffffff - 1; };
const idx = t => Math.round(t * SR);
function add(i, v, pan = 0, rv = 0, dl = 0) {
  if (i < 0 || i >= N) return;
  const gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4);
  L[i] += v * gl * 1.414; R[i] += v * gr * 1.414; RV[i] += v * rv; DL[i] += v * dl;
}
class Biquad {
  constructor() { this.x1 = this.x2 = this.y1 = this.y2 = 0; }
  set(type, f, q = 0.707) {
    f = Math.min(Math.max(f, 20), SR * 0.45);
    const w = 2 * Math.PI * f / SR, cs = Math.cos(w), al = Math.sin(w) / (2 * q);
    let b0, b1, b2, a0 = 1 + al, a1 = -2 * cs, a2 = 1 - al;
    if (type === 'lp') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; }
    else if (type === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; }
    else { b0 = al; b1 = 0; b2 = -al; } // band-pass
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0; return this;
  }
  p(x) { const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; }
}

/* ---------- harmonia ---------- */
const PROG = [
  { bass: 45, ch: [57, 60, 64] },   // Am
  { bass: 41, ch: [57, 60, 65] },   // F
  { bass: 48, ch: [55, 60, 64] },   // C
  { bass: 43, ch: [55, 59, 62] },   // G
];
const FINAL = { bass: 36, ch: [55, 60, 64, 67, 74] }; // C add9
const chordIdx = t => Math.max(0, Math.floor((t - DRUMS_ON) / 2) + 2) % 4; // C na entrada da bateria
const chordAt = t => t >= HIT ? FINAL : PROG[chordIdx(t)];

/* ---------- sidechain ---------- */
for (let i = 0; i < N; i++) {
  const t = i / SR;
  SC[i] = (t >= DRUMS_ON && t < DRUMS_OFF) ? 1 - 0.55 * Math.exp(-((t - DRUMS_ON) % BEAT) / 0.09) : 1;
}

/* ---------- pad ---------- */
{
  const fl = new Biquad(), fr = new Biquad();
  const segs = [];
  const bounds = [0];
  for (let b = DRUMS_ON - 2 * Math.floor(DRUMS_ON / 2); b < HIT; b += 2) if (b > 0) bounds.push(b);
  bounds.push(HIT);
  for (let i = 0; i < bounds.length - 1; i++) {
    const c = chordIdx(bounds[i]), last = segs[segs.length - 1];
    if (last && last.c === c) last[1] = bounds[i + 1]; // mesmo acorde: estende em vez de reatacar
    else segs.push(Object.assign([bounds[i], bounds[i + 1], PROG[c].ch], { c }));
  }
  segs.push([HIT, DUR, FINAL.ch]);
  const padL = new Float32Array(N), padR = new Float32Array(N);
  for (const [t0, t1, notes] of segs) {
    const final = t0 === HIT;
    const rel = final ? 0 : 0.35, i0 = idx(t0), i1 = Math.min(N, idx(t1 + rel));
    for (const [k, m] of notes.entries()) for (const [d, pan] of [[-8, -0.7], [0, 0], [8, 0.7]]) {
      const f = mtof(m) * Math.pow(2, d / 1200); let ph = (k * 0.31 + d * 0.01) % 1;
      for (let i = i0; i < i1; i++) {
        const t = i / SR - t0; ph += f / SR; ph -= Math.floor(ph);
        let env = Math.min(1, t / 0.18);
        if (!final && i / SR > t1) env *= Math.max(0, 1 - (i / SR - t1) / rel);
        if (final) env *= Math.exp(-t / 2.2);
        const v = (2 * ph - 1) * env * 0.022;
        const gl = (1 - pan) / 2, gr = (1 + pan) / 2;
        padL[i] += v * gl; padR[i] += v * gr;
      }
    }
  }
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    if (i % 64 === 0) {
      let fc = t < DRUMS_ON ? 350 + 1500 * (t / DRUMS_ON) ** 2 : 1700 + 500 * Math.sin(t * Math.PI / 4);
      if (t >= HIT) fc = 2600 * Math.exp(-(t - HIT) / 2.5) + 500;
      fl.set('lp', fc, 0.9); fr.set('lp', fc, 0.9);
    }
    const g = SC[i] * (t < DRUMS_ON ? 0.6 + 0.4 * t / DRUMS_ON : 1);
    const l = fl.p(padL[i]) * g, r = fr.p(padR[i]) * g;
    L[i] += l; R[i] += r; RV[i] += (l + r) * 0.35;
  }
}

/* ---------- arpejo (pluck em semicolcheias) ---------- */
{
  const pat = [0, 1, 2, 3, 2, 1, 2, 3];
  const f = new Biquad();
  for (let s = 0; s * 0.125 < HIT; s++) {
    const t0 = s * 0.125, c = chordAt(t0).ch, deg = pat[s % 8];
    const m = (deg === 3 ? c[0] + 12 : c[deg]) + 12;
    const intro = t0 < DRUMS_ON, lvl = (intro ? 0.05 + 0.03 * t0 / DRUMS_ON : 0.075) * (s % 4 === 0 ? 1.15 : 0.9);
    const fr = mtof(m), i0 = idx(t0), len = idx(0.22); let ph = 0;
    const cut = intro ? 900 + 1800 * t0 / DRUMS_ON : 2600 + 900 * Math.sin(t0 * 0.7);
    f.x1 = f.x2 = f.y1 = f.y2 = 0;
    for (let j = 0; j < len; j++) {
      const t = j / SR; ph += fr / SR; ph -= Math.floor(ph);
      if (j % 32 === 0) f.set('lp', 400 + cut * Math.exp(-t / 0.05), 2.2);
      const v = f.p(ph < 0.3 ? 1 : -1) * Math.exp(-t / 0.075) * lvl * Math.min(1, j / 40);
      add(i0 + j, v * SC[Math.min(N - 1, i0 + j)], (s % 2 ? 0.25 : -0.25), 0.25, 0.5);
    }
  }
}

/* ---------- baixo ---------- */
{
  const f = new Biquad();
  for (let t0 = DRUMS_ON; t0 < DRUMS_OFF - 1e-6; t0 += 0.25) {
    if (inBreath(t0)) continue; // respiro antes do sucesso
    const step = Math.round((t0 - DRUMS_ON) / 0.25) % 8;
    const m = chordAt(t0).bass + ([3, 7].includes(step) ? 12 : 0);
    const fr = mtof(m), i0 = idx(t0), len = idx(0.24); let ph = 0;
    for (let j = 0; j < len; j++) {
      const t = j / SR; ph += fr / SR; ph -= Math.floor(ph);
      if (j % 32 === 0) f.set('lp', 220 + 900 * Math.exp(-t / 0.04), 1.4);
      const v = (f.p(2 * ph - 1) * 0.6 + Math.sin(2 * Math.PI * ph) * 0.7) * Math.exp(-t / 0.16) * Math.min(1, j / 60) * 0.19;
      add(i0 + j, v * SC[Math.min(N - 1, i0 + j)], 0, 0, 0);
    }
  }
  // nota final longa
  const fr = mtof(FINAL.bass), i0 = idx(HIT); let ph = 0;
  for (let j = 0; i0 + j < N; j++) { const t = j / SR; ph += fr / SR;
    add(i0 + j, Math.sin(2 * Math.PI * ph) * Math.exp(-t / 1.4) * 0.4, 0); }
}

/* ---------- bateria ---------- */
function kick(t0, g = 1) {
  const i0 = idx(t0); let ph = 0;
  for (let j = 0; j < idx(0.45); j++) {
    const t = j / SR, f = 45 + 110 * Math.exp(-t / 0.028);
    ph += f / SR;
    const v = Math.sin(2 * Math.PI * ph) * Math.exp(-t / 0.2) + (j < 90 ? noise() * 0.25 * (1 - j / 90) : 0);
    add(i0 + j, v * 0.55 * g, 0);
  }
}
function hat(t0, g = 1, dec = 0.035) {
  const f = new Biquad().set('hp', 7500, 0.8), i0 = idx(t0);
  for (let j = 0; j < idx(dec * 6); j++) add(i0 + j, f.p(noise()) * Math.exp(-j / SR / dec) * 0.16 * g, 0.3, 0.05);
}
function clap(t0) {
  const f = new Biquad().set('bp', 1500, 1.2), i0 = idx(t0);
  for (let j = 0; j < idx(0.35); j++) {
    const t = j / SR, burst = t < 0.03 ? Math.exp(-((t % 0.01) / 0.003)) : Math.exp(-(t - 0.03) / 0.12);
    add(i0 + j, f.p(noise()) * burst * 0.55 + Math.sin(2 * Math.PI * 190 * t) * Math.exp(-t / 0.03) * 0.15, -0.1, 0.45);
  }
}
function crash(t0, g = 1) {
  const f = new Biquad().set('hp', 4500, 0.7), i0 = idx(t0);
  const fr = [3150, 4470, 5810, 7230];
  for (let j = 0; j < idx(2.2); j++) {
    const t = j / SR; let m = 0; for (const q of fr) m += (Math.sin(2 * Math.PI * q * t) > 0 ? 1 : -1);
    add(i0 + j, f.p(noise() * 0.8 + m * 0.08) * Math.exp(-t / 0.65) * 0.14 * g, 0.2, 0.4);
  }
}
function riser(a, b, g = 1) {
  const f = new Biquad(), i0 = idx(a), i1 = idx(b);
  for (let i = i0; i < i1; i++) {
    const p = (i - i0) / (i1 - i0);
    if ((i - i0) % 32 === 0) f.set('bp', 300 + 6000 * p * p, 2.5);
    add(i, f.p(noise()) * p * p * 0.35 * g, Math.sin(p * 9) * 0.5, 0.3);
  }
}
for (let t = DRUMS_ON; t < DRUMS_OFF - 1e-6; t += BEAT) {
  if (inBreath(t) || t >= GROOVE_END) continue;
  kick(t, M.kick ?? 1);
}
if (M.hatsFrom != null) for (let t = M.hatsFrom; t < GROOVE_END; t += BEAT) hat(t + 0.25, 1);
if (M.doubleHatsFrom != null) for (let t = M.doubleHatsFrom; t < GROOVE_END; t += 0.25) if (Math.round(t * 4) % 2 === 0) hat(t + 0.125, 0.4, 0.02);
// palmas nos tempos 2 e 4: o início é ajustado ao compasso
if (M.clapsFrom != null) {
  const CLAPS_FROM = DRUMS_ON + 2 * Math.ceil((M.clapsFrom - DRUMS_ON) / 2 - 1e-9);
  for (let t = CLAPS_FROM; t < GROOVE_END; t += 2) { clap(t + 0.5); clap(t + 1.5); }
}
for (const [t, g] of M.crashes) crash(t, g);
for (const [a, b, g] of M.risers) riser(a, b, g);
// impacto final
kick(HIT, 0.95); crash(HIT, 1.2);
{ const i0 = idx(HIT); for (let j = 0; j < idx(1.5); j++) { const t = j / SR;
  add(i0 + j, Math.sin(2 * Math.PI * (38 + 30 * Math.exp(-t / 0.08)) * t) * Math.exp(-t / 0.6) * 0.28, 0, 0.2); } }

/* ---------- SFX de interface ---------- */
function click(t0, g = 1) {
  const i0 = idx(t0), hp = new Biquad().set('hp', 3000, 0.7);
  for (let j = 0; j < idx(0.08); j++) {
    const t = j / SR;
    const v = Math.sin(2 * Math.PI * 3200 * t) * Math.exp(-t / 0.006) * 0.5
            + Math.sin(2 * Math.PI * 1700 * t) * Math.exp(-t / 0.02) * 0.35
            + Math.sin(2 * Math.PI * 170 * t) * Math.exp(-t / 0.025) * 0.5
            + (j < 150 ? hp.p(noise()) * (1 - j / 150) * 0.6 : 0);
    add(i0 + j, v * 0.75 * g, 0.15, 0.12);
  }
}
function pop(t0) {
  const i0 = idx(t0); let ph = 0;
  for (let j = 0; j < idx(0.12); j++) { const t = j / SR; ph += (600 + 900 * Math.min(1, t / 0.04)) / SR;
    add(i0 + j, Math.sin(2 * Math.PI * ph) * Math.exp(-t / 0.035) * Math.min(1, j / 30) * 0.2, -0.2, 0.2); }
}
function whoosh(tc, g = 1) {
  const a = tc - 0.5, b = tc + 0.3, f1 = new Biquad(), f2 = new Biquad();
  for (let i = idx(a); i < idx(b); i++) {
    const t = i / SR, p = (t - a) / (tc - a);
    const env = t < tc ? Math.pow(p, 2.2) : Math.exp(-(t - tc) / 0.08);
    if (i % 32 === 0) { const fc = t < tc ? 300 + 3200 * p * p : 3500 * Math.exp(-(t - tc) / 0.12) + 600; f1.set('bp', fc, 1.6); f2.set('bp', fc * 1.5, 2); }
    const pan = Math.max(-1, Math.min(1, (t - tc) / 0.4));
    add(i, (f1.p(noise()) + 0.5 * f2.p(noise())) * env * 0.42 * g, pan, 0.25);
  }
}
function bell(t0, m, g) {
  const f = mtof(m), i0 = idx(t0);
  for (let j = 0; j < idx(1.6); j++) { const t = j / SR;
    const v = Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.6) + 0.35 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t / 0.18) + 0.15 * Math.sin(2 * Math.PI * f * 5.4 * t) * Math.exp(-t / 0.07);
    add(i0 + j, v * g * Math.min(1, j / 20), 0.1, 0.5, 0.2); }
}
(SFX.clicks || []).forEach(t => click(t));
(SFX.hovers || []).forEach(t => click(t, 0.35));
(SFX.pops || []).forEach(t => pop(t));
(SFX.whooshes || []).forEach(t => whoosh(t, (SFX.softWhooshes || []).includes(t) ? 0.55 : 1));
[].concat(SFX.chime ?? []).forEach(tc => [84, 88, 91, 96].forEach((m, k) => bell(tc + k * 0.125, m, 0.22)));

/* ---------- delay ping-pong (arp) ---------- */
{
  const d = idx(0.375), bl = new Float32Array(N), br = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const inL = DL[i] + (i >= d ? br[i - d] * 0.42 : 0);
    const inR = (i >= d ? bl[i - d] * 0.42 : 0);
    bl[i] = inL; br[i] = inR;
    L[i] += (i >= d ? bl[i - d] : 0) * 0.35; R[i] += (i >= d ? br[i - d] : 0) * 0.35;
    RV[i] += (bl[i] + br[i]) * 0.1;
  }
}

/* ---------- reverb (Freeverb simplificado) ---------- */
{
  const sc = SR / 44100;
  const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map(n => Math.round(n * sc));
  const aps = [556, 441, 341, 225].map(n => Math.round(n * sc));
  const run = (spread) => {
    const out = new Float32Array(N);
    for (const n0 of combs) {
      const n = n0 + spread, buf = new Float32Array(n); let p = 0, st = 0;
      for (let i = 0; i < N; i++) { const y = buf[p]; st = y * 0.8 + st * 0.2; buf[p] = RV[i] * 0.015 + st * 0.84; p = (p + 1) % n; out[i] += y; }
    }
    for (const n0 of aps) {
      const n = n0 + spread, buf = new Float32Array(n); let p = 0;
      for (let i = 0; i < N; i++) { const b = buf[p]; const y = -out[i] + b; buf[p] = out[i] + b * 0.5; p = (p + 1) % n; out[i] = y; }
    }
    return out;
  };
  const rl = run(0), rr = run(23);
  for (let i = 0; i < N; i++) { L[i] += rl[i]; R[i] += rr[i]; }
}

/* ---------- master ---------- */
const hpL = new Biquad().set('hp', 28), hpR = new Biquad().set('hp', 28);
let pre = 0, peak = 0;
for (let i = 0; i < N; i++) { L[i] = hpL.p(L[i]); R[i] = hpR.p(R[i]); pre = Math.max(pre, Math.abs(L[i]), Math.abs(R[i])); }
const drive = 1.05 / pre; // saturação suave: só os picos encostam no joelho do tanh
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const fade = Math.min(1, t / 0.15) * (t > DUR - 1.2 ? Math.max(0, (DUR - t) / 1.2) : 1);
  L[i] = Math.tanh(L[i] * drive) * fade; R[i] = Math.tanh(R[i] * drive) * fade;
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
const norm = 0.89 / peak;
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * norm)) * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * norm)) * 32767), 46 + i * 4);
}
fs.writeFileSync(out, buf);
console.log('wav ok', out, 'pico pré-saturação', pre.toFixed(3));
