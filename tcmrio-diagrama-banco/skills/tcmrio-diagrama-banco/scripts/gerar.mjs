#!/usr/bin/env node
// Gera páginas HTML interativas de diagramas de banco. Só usa o Node (18+), sem dependências.
//
//   node gerar.mjs tabelas    <schema.json>
//   node gerar.mjs iniciar    <schema.json> <novo.diagrama.json> <tabela|padrão*> [...]
//   node gerar.mjs posicionar <x.diagrama.json> [--refazer]
//   node gerar.mjs gerar      [--rascunho] <x.diagrama.json> [...]
//
// O formato do .diagrama.json está em references/formato.md.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { posicionar, faixas, rotear } from './arranjo.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const CORES = ['#8a5a12', '#23708a', '#092f57', '#a03a3d', '#6b4a8e', '#4d6175', '#3f6b2f', '#8c3f6e'];
const FALTA = 'PREENCHER';

class Erro extends Error {}
const falha = m => { throw new Erro(m); };
const lerJson = f => {
  if (!fs.existsSync(f)) falha(`arquivo não encontrado: ${f}`);
  try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { falha(`${f} não é um JSON válido: ${e.message}`); }
};
const gravarJson = (f, o) => fs.writeFileSync(f, JSON.stringify(o, null, 2) + '\n');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const rico = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
const plural = (n, um, varios) => `${num(n)} ${n === 1 ? um : varios}`;
const num = n => Number(n).toLocaleString('pt-BR');

// ---------- esquema ----------
function abrirEsquema(arquivo) {
  const e = lerJson(arquivo);
  if (!Array.isArray(e.tables)) falha(`${arquivo} não tem a lista "tables" (veja references/formato.md)`);
  const nomes = new Map(), completos = new Map();
  for (const t of e.tables) {
    if (!t.name || !Array.isArray(t.columns)) falha(`tabela sem "name" ou "columns" em ${arquivo}`);
    completos.set(`${t.schema ?? ''}.${t.name}`, t);
    nomes.set(t.name, [...(nomes.get(t.name) || []), t]);
  }
  const achar = (nome, esquema) => {
    if (esquema != null && completos.has(`${esquema}.${nome}`)) return completos.get(`${esquema}.${nome}`);
    if (completos.has(nome)) return completos.get(nome);
    const l = nomes.get(nome) || [];
    if (l.length > 1) falha(`há mais de uma tabela "${nome}": use ${l.map(t => `${t.schema}.${t.name}`).join(' ou ')}`);
    return l[0];
  };
  return { bruto: e, tabelas: e.tables, achar };
}

const fks = t => (t.foreign_keys || []).map(f => ({ filho: t, cols: f.columns, nomePai: f.ref_table, esquemaPai: f.ref_schema ?? t.schema, pcols: f.ref_columns, logica: false, orfaos: 0 }));
function logicas(esq, cfg) {
  const doEsquema = (esq.bruto.logical_relationships || []).map(r => ({ filho: esq.achar(r.table, r.schema), cols: r.columns, nomePai: r.ref_table, esquemaPai: r.ref_schema ?? r.schema, pcols: r.ref_columns, orfaos: r.orphans || 0 }));
  const daCfg = (cfg?.relacoesLogicas || []).map(r => ({ filho: esq.achar(r.tabela) || falha(`relacoesLogicas: tabela ${r.tabela} não existe`), cols: r.colunas, nomePai: r.pai, pcols: r.colunasPai, orfaos: r.orfaos || 0 }));
  return [...doEsquema, ...daCfg].filter(r => r.filho).map(r => ({ ...r, logica: true }));
}
const pk = t => t.primary_key?.columns || [];

// "no máximo um filho" só quando uma chave ou índice único cabe nas colunas da relação
function unico(t, cols) {
  const filtroNulo = w => !w || /^[\s()\[\]"`\w]*IS NOT NULL[\s()]*$/i.test(w);
  const chaves = [pk(t), ...(t.unique_constraints || []).map(u => u.columns), ...(t.indexes || []).filter(i => i.unique && filtroNulo(i.where)).map(i => i.columns)];
  return chaves.some(c => c?.length && c.every(x => cols.includes(x)));
}

function relacoesEntre(esq, cfg, chaveDe) {
  const externa = k => cfg.tabelas[k].externa, l = [], vistos = new Set();
  const dentro = [], fora = [], omitidas = [];
  for (const t of chaveDe.keys()) dentro.push(...fks(t));
  dentro.push(...logicas(esq, cfg).filter(r => chaveDe.has(r.filho)));
  for (const r of dentro) {
    const pai = esq.achar(r.nomePai, r.esquemaPai), f = chaveDe.get(r.filho), p = pai && chaveDe.get(pai), id = `${f}|${r.cols}|${r.nomePai}`;
    if (vistos.has(id)) continue;
    vistos.add(id);
    for (const c of r.cols) if (!r.filho.columns.some(x => x.name === c)) falha(`a relação ${r.nomePai}>${f} usa a coluna inexistente ${f}.${c}`);
    if (!p) { fora.push({ ...r, f }); continue; }
    for (const c of r.pcols || falha(`a relação ${p}>${f} não informa as colunas do pai`)) if (!pai.columns.some(x => x.name === c)) falha(`a relação ${p}>${f} usa a coluna inexistente ${p}.${c}`);
    if (externa(p) && externa(f)) { omitidas.push(`${p}>${f}`); continue; }
    const nula = r.cols.some(c => r.filho.columns.find(x => x.name === c).nullable);
    l.push({ p, f, cols: r.cols, pcols: r.pcols, logica: r.logica, opt: nula || r.orfaos > 0, um: unico(r.filho, r.cols) });
  }
  const conta = {};
  l.forEach(r => { const k = `${r.p}>${r.f}`; conta[k] = (conta[k] || 0) + 1; });
  l.forEach(r => { r.chave = `${r.p}>${r.f}`; if (conta[r.chave] > 1) r.chave += ':' + r.cols.join('+'); });
  return { rel: l, fora, omitidas };
}

// ---------- modelo do diagrama ----------
// Um nome de campo errado seria ignorado em silêncio; aqui ele vira erro.
const CAMPOS = {
  '': 'titulo resumo esquema saida marcas estilo maxColunas areas tabelas relacoesLogicas relacoes referencias roteiros tituloIdeias ideias tituloCuidados cuidados rodape',
  estilo: 'fonte cabecalho destaque', marcas: 'inferido remover', areas: 'nome descricao cor',
  tabelas: 'nome area descricao descricoes valores dominio externa colunas link coluna y', relacoesLogicas: 'tabela colunas pai colunasPai orfaos', referencias: 'nome texto',
  roteiros: 'nome passos', ideias: 'titulo texto contagens tabela codigo', cuidados: 'titulo texto tabela',
};
function conferirCampos(cfg, erros) {
  const ver = (o, tipo, onde) => { for (const k of Object.keys(o || {})) if (!CAMPOS[tipo].split(' ').includes(k)) erros.push(`campo desconhecido: ${onde}${k} (aceitos: ${CAMPOS[tipo].replaceAll(' ', ', ')})`); };
  ver(cfg, '', ''); ver(cfg.estilo, 'estilo', 'estilo.'); ver(cfg.marcas, 'marcas', 'marcas.');
  for (const t of ['areas', 'tabelas', 'relacoesLogicas', 'referencias', 'roteiros', 'ideias', 'cuidados']) for (const [k, v] of Object.entries(cfg[t] || {})) ver(v, t, `${t}.${k}.`);
}

function montar(arqCfg, cfg, rascunho) {
  const erros = [], avisos = [], pasta = path.dirname(path.resolve(arqCfg));
  conferirCampos(cfg, erros);
  const esq = abrirEsquema(path.resolve(pasta, cfg.esquema || falha('falta "esquema" na configuração')));
  if (!cfg.tabelas || !Object.keys(cfg.tabelas).length) falha('falta "tabelas" na configuração');
  const areas = cfg.areas && Object.keys(cfg.areas).length ? cfg.areas : { geral: { nome: 'Tabelas' } };
  const chaveDe = new Map();
  for (const k of Object.keys(cfg.tabelas)) {
    const t = esq.achar(k) || falha(`a tabela ${k} não existe no esquema`);
    if (chaveDe.has(t)) falha(`a tabela ${k} aparece duas vezes na configuração`);
    chaveDe.set(t, k);
  }
  const { rel, fora, omitidas } = relacoesEntre(esq, cfg, chaveDe);
  const texto = (v, onde) => { if (!v || String(v).includes(FALTA)) { (rascunho ? avisos : erros).push(`falta preencher ${onde}`); return v || FALTA; } return v; };
  const marcas = cfg.marcas || {};
  const limpa = s => {
    if (!s) return '';
    const inf = marcas.inferido && s.includes(`[${marcas.inferido}]`), outras = (marcas.remover || []).some(m => s.includes(`[${m}]`));
    for (const m of [...(marcas.remover || []), marcas.inferido].filter(Boolean)) s = s.replaceAll(new RegExp(`\\s*\\[${m}\\]`, 'g'), '');
    return s.replace(/\s+([.,])/g, '$1').trim() + (inf ? (outras ? ' (em parte inferido)' : ' (inferido)') : '');
  };
  const refs = cfg.referencias || {};
  for (const r of Object.keys(refs)) { const i = r.lastIndexOf('.'), t = r.slice(0, i); if (!cfg.tabelas[t] || !esq.achar(t).columns.some(c => c.name === r.slice(i + 1))) erros.push(`referencias: ${r} não é uma coluna do diagrama`); }

  const T = {};
  for (const [t, k] of chaveDe) {
    const c = cfg.tabelas[k], area = c.area ?? Object.keys(areas)[0];
    if (!areas[area]) falha(`${k}: a área "${area}" não existe`);
    const chaves = new Set(pk(t)), estrang = new Set(fks(t).flatMap(f => f.cols));
    const usadas = new Set(rel.flatMap(r => [...(r.p === k ? r.pcols : []), ...(r.f === k ? r.cols : [])]));
    const saem = new Map();
    for (const r of fora.filter(r => r.f === k)) r.cols.forEach(x => saem.set(x, { nome: r.nomePai, texto: `tabela ${r.nomePai}`, fk: !r.logica }));
    for (const [r, v] of Object.entries(refs)) if (r.startsWith(k + '.') && !r.slice(k.length + 1).includes('.')) { const x = r.slice(k.length + 1); saem.set(x, { nome: v.nome, texto: v.texto || v.nome, fk: estrang.has(x) }); }
    for (const x of [...(c.colunas || []), ...Object.keys(c.descricoes || {})]) if (!t.columns.some(q => q.name === x)) falha(`${k}: a coluna ${x} não existe`);
    const mostra = x => chaves.has(x) || usadas.has(x) || (c.colunas || []).includes(x) || (!c.externa && (estrang.has(x) || saem.has(x)));
    let cartao = t.columns.filter(q => mostra(q.name));
    if (!cartao.length) cartao = t.columns.slice(0, 3);
    const umaCol = new Set([...(t.unique_constraints || []), ...(t.indexes || []).filter(i => i.unique)].filter(u => u.columns.length === 1).map(u => u.columns[0]));
    const desc = c.descricao || limpa(t.description || t.comment);
    T[k] = {
      nome: texto(c.nome, `${k}.nome`), fisico: t.name + (/view/.test(t.kind || '') ? ' (view)' : ''), area, dominio: c.dominio ?? !!c.valores, externa: !!c.externa,
      valores: c.valores && (Array.isArray(c.valores) ? c.valores : Object.entries(c.valores)), desc: texto(desc, `${k}.descricao (o esquema não traz)`), linhas: /view/.test(t.kind || '') ? null : t.row_estimate ?? null, link: c.link,
      cartao: cartao.map(q => ({ n: q.name, pk: chaves.has(q.name), fk: estrang.has(q.name), opt: !!q.nullable, ref: saem.get(q.name) })),
      colunas: t.columns.map(q => ({ n: q.name, tipo: q.type, nulo: !!q.nullable, pk: chaves.has(q.name), fk: estrang.has(q.name), uk: umaCol.has(q.name) && !chaves.has(q.name), desc: c.descricoes?.[q.name] ?? limpa(q.description || q.comment) })),
      fora: [...saem].map(([n, v]) => [n, v.texto + (v.fk ? '' : ' (sem FK)')]),
      fixaC: c.coluna, fixaY: c.y,
    };
  }

  // textos ligados à estrutura
  const frases = cfg.relacoes || {}, chavesRel = new Map(rel.map((r, i) => [r.chave, i]));
  rel.forEach(r => { r.frase = texto(frases[r.chave], `relacoes["${r.chave}"]`); });
  Object.keys(frases).forEach(k => chavesRel.has(k) || erros.push(`relacoes["${k}"] ${omitidas.includes(k) ? 'liga duas tabelas externas e não é desenhada; apague a frase' : 'não existe no esquema; as chaves válidas estão em "Relações"'}`));
  const daTabela = (k, onde) => T[k] || erros.push(`${onde}: a tabela ${k} não está no diagrama`);
  const roteiros = (cfg.roteiros || []).map(r => ({
    nome: texto(r.nome, 'nome de um roteiro'), passos: (r.passos || []).map((s, i) => {
      const onde = `roteiro "${r.nome}", passo ${i + 1}`;
      if (!s.tabelas?.length) erros.push(`${onde}: informe ao menos uma tabela`);
      (s.tabelas || []).forEach(k => daTabela(k, onde));
      (s.relacoes || []).forEach(k => chavesRel.has(k) || erros.push(`${onde}: a relação ${k} não existe`));
      return { titulo: texto(s.titulo, onde), texto: texto(s.texto, onde), tabelas: s.tabelas || [], relacoes: (s.relacoes || []).map(k => chavesRel.get(k)) };
    }),
  }));
  const cuidados = (cfg.cuidados || []).map(c => { daTabela(c.tabela, `cuidado "${c.titulo}"`); return { ...c }; });
  return { esq, areas, T, rel, omitidas, roteiros, cuidados, erros, avisos, pasta };
}

// largura única dos cartões, estimada pelo maior texto
function largura(T) {
  let w = 200;
  for (const t of Object.values(T)) {
    w = Math.max(w, 20 + t.fisico.length * 6.6, 20 + t.nome.length * 8.3);
    for (const c of t.cartao) {
      if (c.ref && !c.ref.fk && 34 + c.n.length * 7.5 + 24 + c.ref.nome.length * 6.4 > 260) c.ref = { ...c.ref, curto: true };
      w = Math.max(w, 34 + c.n.length * 7.5 + (c.ref ? (c.ref.fk ? 38 : c.ref.curto ? 18 : 24 + c.ref.nome.length * 6.4) : c.fk ? 24 : 0));
    }
  }
  return Math.min(300, Math.ceil(w / 2) * 2);
}

function desenhar(m, cfg) {
  const nos = Object.entries(m.T).map(([k, t]) => ({ k, linhas: t.cartao.map(c => c.n), area: t.area, fixaC: t.fixaC, fixaY: t.fixaY }));
  const porK = new Map(nos.map(n => [n.k, n]));
  const arestas = m.rel.map(r => ({ ...r, p: porK.get(r.p), f: porK.get(r.f) }));
  posicionar(nos, arestas, cfg.maxColunas || 5);
  const W = largura(m.T), r = rotear(nos, arestas, W), f = faixas(nos, r.X, W);
  return { nos, W, ...r, faixas: f.faixas, H: f.H, avisos: [...r.avisos, ...f.avisos] };
}

function contraste(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) falha(`a cor ${hex} precisa estar no formato #rrggbb`);
  const [r, g, b] = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

// ---------- página ----------
function pagina(cfg, m, des, arqCfg) {
  const { T, rel } = m, est = cfg.estilo || {}, meta = m.esq.bruto.meta || {};
  const troca = s => s.replaceAll('{tabelas}', Object.keys(T).length).replaceAll('{relacoes}', rel.length);
  const cores = {};
  Object.entries(m.areas).forEach(([k, a], i) => { cores[k] = a.cor || CORES[i % CORES.length]; if (contraste(cores[k]) < 4.5) m.avisos.push(`a cor ${cores[k]} da área "${k}" é clara demais para texto branco`); });
  const tabela = (cab, linhas) => `<table class="pares"><tr>${cab.map(c => `<th>${rico(c)}</th>`).join('')}</tr>${linhas.map(l => `<tr>${l.map(c => `<td>${rico(c)}</td>`).join('')}</tr>`).join('')}</table>`;
  const ideias = (cfg.ideias || []).map(i => {
    let h = `<div><h3>${rico(i.titulo)}</h3><p>${rico(i.texto)}</p>`;
    if (i.contagens) h += tabela(['Tabela', 'Linhas'], i.contagens.map(k => [(T[k] || falha(`ideias: a tabela ${k} não está no diagrama`)).nome, T[k].linhas == null ? '–' : num(T[k].linhas)]));
    if (i.tabela) h += tabela(i.tabela.colunas, i.tabela.linhas);
    if (i.codigo) h += `<pre>${esc([].concat(i.codigo).join('\n')).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')}</pre>`;
    return h + '</div>';
  });
  const risco = t => `<svg width="34" height="8"><path d="M0 4H34" stroke="#7d92a5" stroke-width="2"${t ? ' stroke-dasharray="6 5"' : ''}/></svg>`;
  const lista = Object.values(T);
  const legenda = ['<svg width="14" height="14" viewBox="0 0 14 14"><use href="#ui-chave"/></svg>chave primária',
    rel.some(r => !r.logica) && '<b>FK</b> chave estrangeira no banco', lista.some(t => t.cartao.some(c => c.ref)) && '<b>↗</b> aponta para fora do diagrama',
    '<b>1</b> exatamente um', '<b>0..1</b> nenhum ou um', '<b>N</b> zero ou mais', rel.some(r => !r.logica) && risco() + 'o banco garante', rel.some(r => r.logica) && risco(1) + 'sem FK no banco',
    lista.some(t => t.externa) && '<svg width="22" height="14"><rect x="1" y="1" width="20" height="12" rx="3" fill="none" stroke="#7d92a5" stroke-width="1.5" stroke-dasharray="3 2"/></svg>tabela de outro diagrama',
  ].filter(Boolean).map(x => `<li>${x}</li>`).join('');
  let fonte = '', familia = '';
  if (est.fonte) {
    const f = path.resolve(m.pasta, est.fonte.arquivo);
    if (!fs.existsSync(f)) falha(`fonte não encontrada: ${f}`);
    if (!/\.woff2$/i.test(f)) falha('estilo.fonte.arquivo precisa ser .woff2');
    if (/["'<>;{}]/.test(est.fonte.familia)) falha('estilo.fonte.familia tem caractere inválido');
    fonte = `@font-face{font-family:"${est.fonte.familia}";font-weight:200 900;font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(f).toString('base64')}) format("woff2")}`;
    familia = `"${est.fonte.familia}",`;
  }
  const cab = est.cabecalho || '#092f57', destaque = est.destaque || '#23708a';
  for (const c of [cab, destaque]) if (contraste(c) < 4.5) m.avisos.push(`a cor ${c} do estilo é clara demais para texto branco`);
  const dados = {
    L: des.L, H: des.H, W: des.W, onde: meta.environment ? ` no banco de ${meta.environment}` : '',
    areas: Object.fromEntries(Object.entries(m.areas).map(([k, a]) => [k, { nome: a.nome || k, descricao: a.descricao || '', cor: cores[k] }])),
    faixas: des.faixas.map(f => ({ area: f.area, x: f.x, y: f.y0, w: f.w, h: f.y1 - f.y0 })),
    tabelas: Object.fromEntries(des.nos.map(n => { const { fixaC, fixaY, ...t } = T[n.k]; return [n.k, { ...t, x: des.X[n.c], y: n.y, h: n.h }]; })),
    relacoes: rel.map((r, i) => ({ p: r.p, f: r.f, cols: r.cols, pcols: r.pcols, logica: r.logica, frase: r.frase, ...des.linhas[i] })),
    roteiros: m.roteiros, cuidados: m.cuidados,
  };
  const partes = {
    TITULO: esc(cfg.titulo), RESUMO: rico(troca(cfg.resumo || '')), LEGENDA: legenda, FONTE: fonte, FAMILIA: familia, CABECALHO: cab, DESTAQUE: destaque,
    IDEIAS: ideias.length ? `<section class="sec"><h2>${rico(cfg.tituloIdeias || 'O que saber antes de consultar')}</h2><div class="ideias">${ideias.join('')}</div></section>` : '',
    CUIDADOS: m.cuidados.length ? `<section class="sec"><h2>${rico(cfg.tituloCuidados || 'Cuidados ao usar estas tabelas')}</h2><ul class="cuidados" id="ui-cuidados"></ul></section>` : '',
    RODAPE: rico(cfg.rodape || `Fonte: \`${path.basename(cfg.esquema)}\`${meta.generated ? `, gerado em ${meta.generated}` : ''}.`),
    DADOS: JSON.stringify(dados).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' '),
  };
  const modelo = fs.readFileSync(path.join(AQUI, '..', 'assets', 'pagina.html'), 'utf8');
  return modelo.replace(/\/\*\{([A-Z]+)\}\*\//g, (_, k) => partes[k] ?? falha(`marcador desconhecido no modelo: ${k}`));
}

// ---------- comandos ----------
function cmdTabelas([arq]) {
  const esq = abrirEsquema(arq || falha('informe o schema.json')), lig = new Map(esq.tabelas.map(t => [t, 0]));
  for (const r of [...esq.tabelas.flatMap(fks), ...logicas(esq)]) { lig.set(r.filho, lig.get(r.filho) + 1); const p = esq.achar(r.nomePai, r.esquemaPai); if (p && p !== r.filho) lig.set(p, lig.get(p) + 1); }
  const grupos = Map.groupBy ? Map.groupBy(esq.tabelas, t => t.domain || t.schema || '') : esq.tabelas.reduce((m, t) => m.set(t.domain || t.schema || '', [...(m.get(t.domain || t.schema || '') || []), t]), new Map());
  for (const [g, l] of grupos) { console.log(`\n${g || '(sem domínio)'}`); for (const t of l) console.log(`  ${t.schema ? t.schema + '.' : ''}${t.name}  ${/view/.test(t.kind || '') ? 'view' : t.row_estimate == null ? 'linhas não informadas' : plural(t.row_estimate, 'linha', 'linhas')}, ${plural(lig.get(t), 'relação', 'relações')}`); }
}

function cmdIniciar([arqEsq, saida, ...padroes]) {
  if (!padroes.length) falha('uso: iniciar <schema.json> <novo.diagrama.json> <tabela|padrão*> [...]');
  if (fs.existsSync(saida)) falha(`${saida} já existe; edite-o ou escolha outro nome`);
  const esq = abrirEsquema(arqEsq), pasta = path.dirname(path.resolve(saida)), escolhidas = new Set();
  for (const p of padroes) {
    const re = new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$', 'i');
    // com curinga, views ficam de fora; para incluir uma, escreva o nome inteiro
    const achadas = esq.tabelas.filter(t => (re.test(t.name) || re.test(`${t.schema}.${t.name}`)) && (!p.includes('*') || !/view/.test(t.kind || '')));
    if (!achadas.length) falha(`nenhuma tabela corresponde a "${p}"`);
    achadas.forEach(t => escolhidas.add(t));
  }
  const repet = t => esq.tabelas.filter(x => x.name === t.name).length > 1;
  const cfg = {
    titulo: FALTA, resumo: `São **{tabelas} tabelas** e **{relacoes} relações**. ${FALTA}`, esquema: path.relative(pasta, path.resolve(arqEsq)).replaceAll('\\', '/'),
    saida: path.basename(saida).replace(/(\.diagrama)?\.json$/, '') + '.html',
    areas: { geral: { nome: FALTA, descricao: FALTA } }, tabelas: {}, relacoes: {}, roteiros: [], ideias: [], cuidados: [],
  };
  const chaveDe = new Map();
  for (const t of escolhidas) { const k = repet(t) ? `${t.schema}.${t.name}` : t.name; chaveDe.set(t, k); cfg.tabelas[k] = { nome: FALTA, area: 'geral', ...(t.description || t.comment ? {} : { descricao: FALTA }) }; }
  const { rel, fora } = relacoesEntre(esq, cfg, chaveDe);
  rel.forEach(r => { cfg.relacoes[r.chave] = FALTA; });
  fs.mkdirSync(pasta, { recursive: true });
  gravarJson(saida, cfg);
  console.log(`${saida}: ${escolhidas.size} tabelas e ${rel.length} relações.`);
  if (fora.length) console.log('Apontam para fora do diagrama (inclua a tabela como "externa" se ajudar a entender):\n' + [...new Set(fora.map(r => `  ${r.f}.${r.cols.join('+')} → ${r.nomePai}`))].join('\n'));
}

function cmdPosicionar(args) {
  const refazer = args.includes('--refazer'), arq = args.find(a => !a.startsWith('--')) || falha('informe o .diagrama.json'), cfg = lerJson(arq);
  if (refazer) for (const t of Object.values(cfg.tabelas)) { delete t.coluna; delete t.y; }
  const m = montar(arq, cfg, true), d = desenhar(m, cfg);
  for (const n of d.nos) Object.assign(cfg.tabelas[n.k], { coluna: n.c, y: n.y });
  gravarJson(arq, cfg);
  console.log(`${arq}: posições gravadas (${d.X.length} colunas, ${d.L}×${d.H}).`);
  d.avisos.forEach(a => console.log('  aviso: ' + a));
}

function cmdGerar(args) {
  const rascunho = args.includes('--rascunho'), arqs = args.filter(a => !a.startsWith('--'));
  if (!arqs.length) falha('informe ao menos um .diagrama.json');
  let ruim = false;
  for (const arq of arqs) {
    try {
      const cfg = lerJson(arq), m = montar(arq, cfg, rascunho);
      for (const [c, v] of [['titulo', cfg.titulo], ['resumo', cfg.resumo], ...Object.entries(m.areas).map(([k, a]) => [`areas.${k}`, `${a.nome ?? ''} ${a.descricao ?? ''}`])]) if (!v || v.includes(FALTA)) (rascunho ? m.avisos : m.erros).push(`falta preencher ${c}`);
      if (m.erros.length) {
        ruim = true;
        console.error(`${arq}: ${m.erros.length} erro(s)\n` + m.erros.map(e => '  - ' + e).join('\n') + '\nRelações do diagrama:\n' + m.rel.map(r => '  ' + r.chave).join('\n'));
        continue;
      }
      const d = desenhar(m, cfg), html = pagina(cfg, m, d, arq), saida = path.resolve(m.pasta, cfg.saida || path.basename(arq).replace(/(\.diagrama)?\.json$/, '') + '.html');
      if (!/\.html?$/i.test(saida)) falha('"saida" precisa terminar em .html');
      fs.writeFileSync(saida, html);
      console.log(`${saida}\n  ${Object.keys(m.T).length} tabelas, ${m.rel.length} relações, ${Object.values(m.T).reduce((a, t) => a + t.colunas.length, 0)} colunas, ${Math.round(html.length / 1024)} KB, desenho de ${d.L}×${d.H}`);
      if (m.omitidas.length) console.log(`  não desenhadas, por ligarem duas tabelas externas: ${m.omitidas.join(', ')}`);
      [...m.avisos, ...d.avisos].forEach(a => console.log('  aviso: ' + a));
    } catch (e) { if (!(e instanceof Erro)) throw e; ruim = true; console.error(`${arq}: ${e.message}`); }
  }
  if (ruim) process.exitCode = 1;
}

const [cmd, ...args] = process.argv.slice(2);
try {
  const c = { tabelas: cmdTabelas, iniciar: cmdIniciar, posicionar: cmdPosicionar, gerar: cmdGerar }[cmd];
  if (!c) falha('uso: node gerar.mjs tabelas|iniciar|posicionar|gerar ... (veja o início do arquivo)');
  c(args);
} catch (e) { if (!(e instanceof Erro)) throw e; console.error(e.message); process.exitCode = 1; }
