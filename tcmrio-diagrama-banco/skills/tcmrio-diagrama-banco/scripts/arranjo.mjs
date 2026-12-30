// Geometria do diagrama: posição dos cartões, faixas das áreas e traçado das linhas.
// Tudo é calculado aqui, e não na página, para que o gerador possa avisar sobre sobreposições.

export const CAB = 50, LINHA = 24, TOPO = 56;
const PAD = 16, TITULO = 44, ENTRE_FAIXAS = 20;

export const altura = n => CAB + n.linhas.length * LINHA + 8;
const ancora = (n, col) => CAB + 4 + n.linhas.indexOf(col) * LINHA + LINHA / 2;
const soma = l => l.reduce((a, b) => a + b, 0);

// Gerador pseudoaleatório com semente fixa: a mesma entrada dá sempre o mesmo desenho.
function sorteio(semente) {
  return () => {
    semente = (semente + 0x6d2b79f5) | 0;
    let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const emColunas = nos => {
  const cols = [];
  for (const n of nos) (cols[n.c] ||= []).push(n);
  for (let i = 0; i < cols.length; i++) (cols[i] ||= []).sort((a, b) => a.o - b.o);
  return cols;
};

function respiro(a, b, ligados) {
  const laco = a.laco;
  if (a.area !== b.area) return TITULO + PAD + ENTRE_FAIXAS + 4 + laco;
  return (ligados.has(a.k + '|' + b.k) ? 52 : 24) + laco;
}

// Alinha cada cartão com os vizinhos, sem deixar que dois se sobreponham (regressão isotônica por coluna).
function alinhar(nos, arestas, ligados, voltas) {
  const cols = emColunas(nos);
  for (const col of cols) {
    let y = TOPO;
    col.forEach((n, i) => { n.y = n.fixaY ?? y; y = n.y + n.h + (col[i + 1] ? respiro(n, col[i + 1], ligados) : 0); });
  }
  for (let v = 0; v < voltas; v++) {
    for (const col of v % 2 ? [...cols].reverse() : cols) {
      let desloc = 0;
      const blocos = [];
      col.forEach((n, i) => {
        const alvos = n.lados.filter(l => l.outro.c !== n.c).map(l => l.outro.y + l.la - l.aqui);
        const peso = n.fixaY != null ? 1e6 : alvos.length || 0.05;
        const alvo = n.fixaY ?? (alvos.length ? soma(alvos) / alvos.length : n.y);
        blocos.push({ v: alvo - desloc, p: peso, itens: [[n, desloc]] });
        while (blocos.length > 1 && blocos.at(-2).v > blocos.at(-1).v) {
          const b = blocos.pop(), a = blocos.at(-1);
          a.v = (a.v * a.p + b.v * b.p) / (a.p + b.p); a.p += b.p; a.itens.push(...b.itens);
        }
        if (col[i + 1]) desloc += n.h + respiro(n, col[i + 1], ligados);
      });
      for (const b of blocos) for (const [n, d] of b.itens) n.y = b.v + d;
    }
  }
  const livres = nos.every(n => n.fixaY == null);
  if (livres) { const m = Math.min(...nos.map(n => n.y)); nos.forEach(n => { n.y += TOPO - m; }); }
  separar(nos);
  nos.forEach(n => { n.y = Math.round(n.y); });
}

const caixa = l => ({
  c0: Math.min(...l.map(n => n.c)), c1: Math.max(...l.map(n => n.c)),
  y0: Math.min(...l.map(n => n.y)) - TITULO, y1: Math.max(...l.map(n => n.y + n.h + n.laco)) + PAD,
});
const porArea = nos => {
  const m = new Map();
  for (const n of nos) m.has(n.area) ? m.get(n.area).push(n) : m.set(n.area, [n]);
  return m;
};
const cruzam = (a, b) => a.c0 <= b.c1 && b.c0 <= a.c1;

// Empurra para baixo a área que invadiria a de cima.
function separar(nos) {
  const areas = [...porArea(nos).values()].map(l => ({ l, m: soma(l.map(n => n.y + n.h / 2)) / l.length })).sort((a, b) => a.m - b.m);
  for (let i = 1; i < areas.length; i++) for (let volta = 0; volta < areas.length; volta++) {
    let mexeu = false;
    for (let j = 0; j < i; j++) {
      const cima = caixa(areas[j].l), baixo = caixa(areas[i].l), falta = cima.y1 + ENTRE_FAIXAS - baixo.y0;
      if (cruzam(cima, baixo) && falta > 0 && baixo.y1 > cima.y0) { areas[i].l.forEach(n => { if (n.fixaY == null) n.y += falta; }); mexeu = true; }
    }
    if (!mexeu) break;
  }
}

function custo(nos, arestas, ligados, maxCols) {
  alinhar(nos, arestas, ligados, 6);
  const cols = emColunas(nos);
  let t = 0;
  const vaos = [];
  for (const a of arestas) {
    if (a.p === a.f) continue;
    const dc = a.f.c - a.p.c, y1 = a.p.y + ancora(a.p, a.pcols[0]), y2 = a.f.y + ancora(a.f, a.cols[0]);
    if (!dc) t += Math.abs(cols[a.p.c].indexOf(a.p) - cols[a.p.c].indexOf(a.f)) === 1 ? 40 : 320;
    else {
      t += Math.abs(y1 - y2) * 0.6 + (Math.abs(dc) - 1) * 260 + (dc < 0 ? 12 : 0);
      if (Math.abs(dc) === 1) (vaos[Math.min(a.p.c, a.f.c)] ||= []).push(dc > 0 ? [y1, y2] : [y2, y1]);
    }
  }
  for (const v of vaos) if (v) for (let i = 0; i < v.length; i++) for (let j = 0; j < i; j++) if ((v[i][0] - v[j][0]) * (v[i][1] - v[j][1]) < 0) t += 70;
  t += Math.max(...nos.map(n => n.y + n.h)) * 1.3;
  t += Math.max(0, cols.length - maxCols) * 5000 + cols.filter(c => !c.length).length * 3000;
  for (const l of porArea(nos).values()) { const c = caixa(l); t += (c.c1 - c.c0 + 1 - new Set(l.map(n => n.c)).size) * 300 + (c.c1 - c.c0) * 25; }
  return t;
}

// Posiciona os cartões que não têm coluna ou y fixados na configuração.
export function posicionar(nos, arestas, maxCols = 5) {
  const ligados = new Set();
  nos.forEach(n => { n.h = altura(n); n.lados = []; n.laco = 0; });
  for (const a of arestas) {
    if (a.p === a.f) { a.p.laco = a.p.laco ? a.p.laco + 18 : 36; continue; }
    ligados.add(a.p.k + '|' + a.f.k).add(a.f.k + '|' + a.p.k);
    const lp = ancora(a.p, a.pcols[0]), lf = ancora(a.f, a.cols[0]);
    a.p.lados.push({ outro: a.f, aqui: lp, la: lf }); a.f.lados.push({ outro: a.p, aqui: lf, la: lp });
  }
  if (nos.every(n => n.fixaC != null && n.fixaY != null)) { nos.forEach(n => { n.c = n.fixaC; n.y = n.fixaY; }); return; }

  // camadas: pais à esquerda, filhos à direita
  const nivel = new Map(nos.map(n => [n, 0]));
  for (let i = 0; i < nos.length; i++) for (const a of arestas) if (a.p !== a.f) nivel.set(a.f, Math.min(maxCols - 1, Math.max(nivel.get(a.f), nivel.get(a.p) + 1)));
  nos.forEach((n, i) => { n.c = n.fixaC ?? nivel.get(n); n.o = n.fixaY ?? i; });

  const foto = () => nos.map(n => [n.c, n.o]), volta = f => nos.forEach((n, i) => { [n.c, n.o] = f[i]; });
  const inicio = foto(), total = Math.min(9000, 1500 + nos.length * 450);
  let melhor = Infinity, guarda = inicio;
  // várias partidas: uma só às vezes para em um arranjo ruim
  for (let semente = 1; semente <= 6; semente++) {
    const rnd = sorteio(semente);
    volta(inicio);
    let atual = custo(nos, arestas, ligados, maxCols);
    if (atual < melhor) { melhor = atual; guarda = foto(); }
    for (let i = 0; i < total; i++) {
      const temp = 260 * (1 - i / total) ** 2 + 0.5, antes = foto();
      const n = nos[Math.floor(rnd() * nos.length)], m = nos[Math.floor(rnd() * nos.length)], r = rnd();
      if (r < 0.08) { // desloca a área inteira, ou troca duas áreas de lugar
        const l = nos.filter(q => q.area === n.area && q.fixaC == null), l2 = nos.filter(q => q.area === m.area && q.fixaC == null), min = x => Math.min(...x.map(q => q.c));
        const dc = l2.length && l !== l2 && n.area !== m.area ? min(l2) - (l.length ? min(l) : 0) : rnd() < 0.5 ? -1 : 1, dy = (rnd() - 0.5) * 2 * nos.length;
        const lim = c => Math.max(0, Math.min(maxCols - 1, c));
        l.forEach(q => { q.c = lim(q.c + dc); if (q.fixaY == null) q.o += dy; });
        if (n.area !== m.area && rnd() < 0.5) l2.forEach(q => { q.c = lim(q.c - dc); });
      } else if (r < 0.45 && n.fixaC == null) { n.c = Math.max(0, Math.min(maxCols - 1, n.c + (rnd() < 0.5 ? -1 : 1))); n.o = m.o + (rnd() - 0.5); }
      else if (r < 0.55 && n.fixaC == null) { n.c = m.c; n.o = m.o + (rnd() - 0.5); }
      else if (n.fixaY == null && m.fixaY == null) { if (n.c === m.c) [n.o, m.o] = [m.o, n.o]; else n.o += (rnd() - 0.5) * 4; }
      const novo = custo(nos, arestas, ligados, maxCols);
      if (novo < atual || rnd() < Math.exp((atual - novo) / temp)) { atual = novo; if (novo < melhor) { melhor = novo; guarda = foto(); } }
      else volta(antes);
    }
  }
  volta(guarda);
  if (nos.every(n => n.fixaC == null)) { const m = Math.min(...nos.map(n => n.c)); nos.forEach(n => { n.c -= m; }); }
  alinhar(nos, arestas, ligados, 40);
}

// ---------- faixas ----------
export function faixas(nos, X, W) {
  const f = [...porArea(nos)].map(([area, l]) => ({ area, ...caixa(l) }));
  const avisos = [];
  for (const a of f) for (const b of f) if (a.area < b.area && cruzam(a, b) && a.y0 < b.y1 && b.y0 < a.y1) avisos.push(`as áreas "${a.area}" e "${b.area}" se sobrepõem: junte as tabelas de cada área em colunas ou alturas próprias`);
  const H = Math.max(...f.map(a => a.y1)), orig = f.map(a => ({ ...a }));
  f.forEach((a, i) => {
    const outros = orig.filter((b, j) => j !== i && cruzam(a, b));
    const acima = outros.filter(b => b.y0 < orig[i].y0), abaixo = outros.filter(b => b.y0 > orig[i].y0);
    if (!acima.length) a.y0 = 0;
    a.y1 = abaixo.length ? Math.max(a.y1, Math.min(...abaixo.map(b => b.y0)) - ENTRE_FAIXAS) : H;
    a.x = X[a.c0] - PAD; a.w = X[a.c1] + W - X[a.c0] + 2 * PAD;
  });
  return { faixas: f, H, avisos };
}

// ---------- linhas ----------
const larg = t => (t.length > 1 ? 29 : 17), recuo = t => (t.length > 1 ? 17 : 12);

function caminho(pts, r = 8) {
  const p = pts.filter((q, i) => !i || Math.abs(q[0] - pts[i - 1][0]) + Math.abs(q[1] - pts[i - 1][1]) > 0.5);
  let d = `M${p[0].join(' ')}`;
  for (let i = 1; i < p.length; i++) {
    const [x, y] = p[i], prox = p[i + 1];
    if (!prox) { d += `L${x} ${y}`; break; }
    const [ax, ay] = p[i - 1], d1 = Math.hypot(x - ax, y - ay), d2 = Math.hypot(prox[0] - x, prox[1] - y), q = Math.min(r, d1 / 2, d2 / 2);
    const u = [(ax - x) / d1, (ay - y) / d1], w = [(prox[0] - x) / d2, (prox[1] - y) / d2];
    d += `L${x + u[0] * q} ${y + u[1] * q}Q${x} ${y} ${x + w[0] * q} ${y + w[1] * q}`;
  }
  return d;
}

export function rotear(nos, arestas, W) {
  const cols = emColunas(nos.map(n => Object.assign(n, { o: n.y }))), ult = cols.length - 1;
  const usadosV = new Set(), pontas = new Map(), raias = [], vaos = Array.from({ length: cols.length }, () => []);
  // o título de cada faixa ocupa o canto superior esquerdo dela
  const titulos = [...porArea(nos).values()].map(l => { const c = caixa(l); return { c: c.c0, y: [c.y0 + 2, c.y0 + 36] }; });
  const rotas = arestas.map(a => ({ a, rp: a.opt ? '0..1' : '1', rf: a.um ? '0..1' : 'N' }));

  // 1. tipo de cada linha e lado em que ela sai e chega
  for (const r of rotas) {
    const { p, f } = r.a;
    if (p === f) { r.tipo = 'laco'; r.n = rotas.filter(q => q.tipo === 'laco' && q.a.p === p).length - 1; continue; }
    if (p.c === f.c) {
      const i = cols[p.c].indexOf(p), j = cols[p.c].indexOf(f), par = [p.k, f.k].sort().join('|');
      if (Math.abs(i - j) === 1 && !usadosV.has(par)) { usadosV.add(par); r.tipo = 'vertical'; continue; }
      const lado = p.c === ult && ult > 0 ? -1 : 1;
      Object.assign(r, { tipo: 'volta', sp: lado, sf: lado });
    } else { const s = p.c < f.c ? 1 : -1; Object.assign(r, { tipo: 'lateral', sp: s, sf: -s }); }
  }

  // 2. altura em que cada linha toca o cartão; grupos diferentes na mesma linha do cartão são afastados
  const ocupa = (n, lado, colunas, grupo, alvo) => {
    const chave = c => `${n.k}|${lado}|${c}`;
    let c = colunas.find(x => pontas.get(chave(x))?.has(grupo)) ?? colunas.find(x => !pontas.has(chave(x))) ?? colunas[0];
    if (!pontas.has(chave(c))) pontas.set(chave(c), new Map());
    const m = pontas.get(chave(c));
    m.has(grupo) ? m.get(grupo).push(alvo) : m.set(grupo, [alvo]);
    return { m, grupo, base: n.y + ancora(n, c) };
  };
  const laterais = rotas.filter(r => r.sp);
  laterais.forEach((r, i) => { r.pf = ocupa(r.a.f, r.sf, r.a.cols, 'F' + i, r.a.p.y); });
  laterais.forEach(r => { r.pp = ocupa(r.a.p, r.sp, r.a.pcols, `P${r.rp}${r.a.logica}`, r.a.f.y); });
  const yDe = ({ m, grupo, base }) => {
    const ord = [...m].sort((a, b) => soma(a[1]) / a[1].length - soma(b[1]) / b[1].length).map(x => x[0]);
    return base + (ord.indexOf(grupo) - (ord.length - 1) / 2) * 16;
  };

  // 3. trechos verticais em cada vão entre colunas
  const trecho = (vao, a, b, tronco, hs) => {
    const t = { min: Math.min(a, b), max: Math.max(a, b), tronco, hs, raia: 0 };
    if (Math.abs(a - b) > 0.5) vaos[vao].push(t);
    return t;
  };
  for (const r of laterais) {
    const { p, f } = r.a;
    r.y1 = yDe(r.pp); r.y2 = yDe(r.pf);
    const g1 = r.sp > 0 ? p.c : p.c - 1, g2 = r.sf > 0 ? f.c : f.c - 1, tronco = `${p.k}|${r.sp}|${r.pp.grupo}|${r.y1}`;
    r.g1 = g1; r.g2 = g2;
    const L = s => (s > 0 ? 'E' : 'D');
    if (g1 === g2) { r.t1 = trecho(g1, r.y1, r.y2, tronco, [[r.y1, L(r.sp)], [r.y2, L(r.sf)]]); continue; }
    const c0 = Math.min(p.c, f.c) + 1, c1 = Math.max(p.c, f.c) - 1;
    const bloq = cols.slice(c0, c1 + 1).flat().map(n => [n.y - 10, n.y + n.h + n.laco + 10]).concat(titulos.filter(t => t.c >= c0 && t.c <= c1).map(t => t.y));
    const livre = y => y >= 40 && !bloq.some(([a, b]) => y > a && y < b) && !raias.some(q => q.c0 <= c1 && c0 <= q.c1 && Math.abs(q.y - y) < 10);
    const cand = [r.y1, r.y2, ...bloq.flat(), ...bloq.flatMap(([a, b]) => [a - 11, b + 11, a - 22, b + 22])].filter(livre);
    const nota = y => Math.abs(y - r.y1) + Math.abs(y - r.y2) + (y !== r.y1 && y !== r.y2 ? 20 : 0);
    r.raia = cand.sort((a, b) => nota(a) - nota(b))[0] ?? Math.max(...bloq.flat()) + 30;
    raias.push({ y: r.raia, c0, c1 });
    r.t1 = trecho(g1, r.y1, r.raia, tronco, [[r.y1, L(r.sp)], [r.raia, L(-r.sp)]]);
    r.t2 = trecho(g2, r.raia, r.y2, 'x' + r.a.chave, [[r.raia, L(-r.sf)], [r.y2, L(r.sf)]]);
  }

  // 4. raias verticais: sem sobreposição e com o mínimo de cruzamentos
  const conflito = (a, b) => a !== b && a.tronco !== b.tronco && a.min - 12 < b.max && b.min - 12 < a.max;
  const corta = (a, b) => a.hs.filter(([y, l]) => y > b.min && y < b.max && (l === 'E' ? b.raia < a.raia : b.raia > a.raia)).length;
  const larguras = vaos.map(v => {
    v.forEach((t, i) => { while (v.slice(0, i).some(q => q.raia === t.raia && conflito(t, q))) t.raia++; });
    const nota = t => soma(v.filter(q => q !== t && q.tronco !== t.tronco).map(q => corta(t, q) + corta(q, t)));
    const max = () => Math.max(0, ...v.map(t => t.raia));
    for (let volta = 0; volta < 6; volta++) {
      const troncos = [...new Set(v.map(t => t.tronco))];
      for (const tr of troncos) {
        const g = v.filter(t => t.tronco === tr), antes = g.map(t => t.raia), lim = max();
        let melhor = [soma(g.map(nota)), antes];
        for (let k = 0; k <= lim; k++) {
          g.forEach(t => { t.raia = k; });
          if (!g.some(t => v.some(q => q.raia === k && conflito(t, q)))) { const x = soma(g.map(nota)); if (x < melhor[0]) melhor = [x, g.map(() => k)]; }
        }
        g.forEach((t, i) => { t.raia = melhor[1][i]; });
      }
      for (let i = 0; i <= max(); i++) for (let j = 0; j < i; j++) {
        const total = () => soma(v.map(nota)), antes = total(), troca = () => v.forEach(t => { t.raia = t.raia === i ? j : t.raia === j ? i : t.raia; });
        troca(); if (total() >= antes) troca();
      }
    }
    return 64 + 12 * max();
  });
  const X = [PAD];
  for (let i = 1; i < cols.length; i++) X[i] = X[i - 1] + W + larguras[i - 1];
  const sobra = laterais.some(r => r.g1 === ult || r.g2 === ult) ? larguras[ult] : PAD;

  // 5. desenho
  const borda = (n, s) => (s > 0 ? X[n.c] + W : X[n.c]), xr = (g, t) => X[g] + W + 32 + 12 * t.raia;
  const saida = rotas.map(r => {
    const { p, f } = r.a;
    if (r.tipo === 'laco') {
      // à esquerda do centro, para não encostar na linha vertical que pode sair do mesmo cartão
      const x = X[p.c] + 52, y = p.y + p.h, e = 26 + r.n * 18, w = 36 + r.n * 5;
      return { pts: [[x - w, y], [x - w, y + e], [x + w, y + e], [x + w, y]], a: [x - 16, y + e], b: [x + 18, y + e] };
    }
    if (r.tipo === 'vertical') {
      // entre áreas, desvia do título da faixa, que fica à esquerda
      const x = X[p.c] + W * (p.area === f.area ? 0.5 : 0.78), s = p.y < f.y ? 1 : -1, y1 = s > 0 ? p.y + p.h : p.y, y2 = s > 0 ? f.y : f.y + f.h;
      return { pts: [[x, y1], [x, y2]], a: [x, y1 + s * 14], b: [x, y2 - s * 14] };
    }
    const x1 = borda(p, r.sp), x2 = borda(f, r.sf), a1 = xr(r.g1, r.t1);
    const pts = r.t2 ? [[x1, r.y1], [a1, r.y1], [a1, r.raia], [xr(r.g2, r.t2), r.raia], [xr(r.g2, r.t2), r.y2], [x2, r.y2]] : [[x1, r.y1], [a1, r.y1], [a1, r.y2], [x2, r.y2]];
    return { pts, a: [x1 + r.sp * recuo(r.rp), r.y1], b: [x2 + r.sf * recuo(r.rf), r.y2] };
  });
  const avisos = [];
  saida.forEach((s, i) => {
    const { a } = rotas[i];
    for (const n of nos) for (let k = 1; k < s.pts.length; k++) {
      const [[ax, ay], [bx, by]] = [s.pts[k - 1], s.pts[k]];
      if (Math.max(ax, bx) > X[n.c] + 2 && Math.min(ax, bx) < X[n.c] + W - 2 && Math.max(ay, by) > n.y + 2 && Math.min(ay, by) < n.y + n.h - 2) { avisos.push(`a linha ${a.chave} passa por cima de ${n.k}`); break; }
    }
  });
  for (const a of nos) for (const b of nos) if (a.k < b.k && a.c === b.c && a.y < b.y + b.h + 8 && b.y < a.y + a.h + 8) avisos.push(`os cartões ${a.k} e ${b.k} se sobrepõem ou se encostam`);
  return { X, L: X[ult] + W + sobra, linhas: saida.map((s, i) => ({ d: caminho(s.pts), a: s.a, b: s.b, ra: rotas[i].rp, rb: rotas[i].rf, la: larg(rotas[i].rp), lb: larg(rotas[i].rf) })), avisos };
}
