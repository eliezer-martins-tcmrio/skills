import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const script = path.join(raiz, 'skills/tcmrio-diagrama-banco/scripts/gerar.mjs');
const ler = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const rodar = (...a) => { const r = spawnSync(process.execPath, [script, ...a], { encoding: 'utf8' }); return { cod: r.status, txt: r.stdout + r.stderr }; };

// cópia do exemplo em pasta temporária, com a configuração e o esquema alterados pelo teste
function caso(t, mudar = () => {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'diagrama-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const cfg = ler(path.join(raiz, 'exemplo/biblioteca.diagrama.json')), esq = ler(path.join(raiz, 'exemplo/schema.json'));
  mudar(cfg, esq);
  fs.writeFileSync(path.join(dir, 'schema.json'), JSON.stringify(esq));
  const arq = path.join(dir, 'b.diagrama.json');
  fs.writeFileSync(arq, JSON.stringify(cfg));
  return { dir, arq, html: () => fs.readFileSync(path.join(dir, 'biblioteca.html'), 'utf8') };
}
const dados = html => JSON.parse(html.match(/^const D=(.*);$/m)[1]);
const tabela = (esq, n) => esq.tables.find(t => t.name === n);

test('a página do exemplo está em dia com o gerador', t => {
  const c = caso(t), r = rodar('gerar', c.arq);
  assert.equal(r.cod, 0, r.txt);
  assert.doesNotMatch(r.txt, /aviso:/);
  assert.equal(c.html(), fs.readFileSync(path.join(raiz, 'exemplo/biblioteca.html'), 'utf8').replaceAll('\r\n', '\n'));
});

test('a página não carrega nada de fora', t => {
  const c = caso(t); rodar('gerar', c.arq);
  assert.doesNotMatch(c.html(), /https?:\/\/|\/\*\{/);
});

test('calcula a cardinalidade a partir do esquema', t => {
  const c = caso(t); rodar('gerar', c.arq);
  const card = Object.fromEntries(dados(c.html()).relacoes.map(r => [`${r.p}>${r.f}`, `${r.ra} ${r.rb}`]));
  assert.equal(card['livro>exemplar'], '1 N');
  assert.equal(card['emprestimo>multa'], '1 0..1');
  assert.equal(card['leitor>leitor'], '0..1 N');
});

test('relação lógica com órfãos vira opcional', t => {
  const c = caso(t, cfg => { cfg.relacoesLogicas[0].orfaos = 2; }); rodar('gerar', c.arq);
  const r = dados(c.html()).relacoes.find(x => x.logica);
  assert.equal(r.ra, '0..1');
});

const recusas = {
  'texto em falta': [cfg => { cfg.tabelas.livro.nome = 'PREENCHER'; }, /falta preencher livro\.nome/],
  'relação sem frase': [cfg => { delete cfg.relacoes['livro>exemplar']; }, /relacoes\["livro>exemplar"\]/],
  'frase de relação que não existe': [cfg => { cfg.relacoes['autor>multa'] = 'x'; }, /autor>multa"\] não existe/],
  'roteiro com relação que não existe': [cfg => { cfg.roteiros[0].passos[0].relacoes = ['a>b']; }, /a relação a>b não existe/],
  'campo com nome errado': [cfg => { cfg.tabelas.livro.descrição = 'x'; }, /campo desconhecido: tabelas\.livro\.descrição/],
  'tabela que saiu do banco': [(cfg, esq) => { esq.tables = esq.tables.filter(t => t.name !== 'multa'); }, /multa não existe/],
  'relação nova no banco': [(cfg, esq) => { tabela(esq, 'multa').columns.push({ name: 'leitor_id', type: 'integer', nullable: false }); tabela(esq, 'multa').foreign_keys.push({ columns: ['leitor_id'], ref_schema: 'public', ref_table: 'leitor', ref_columns: ['id'] }); }, /leitor>multa/],
};
for (const [nome, [mudar, msg]] of Object.entries(recusas)) test('recusa: ' + nome, t => {
  const c = caso(t, mudar), r = rodar('gerar', c.arq);
  assert.equal(r.cod, 1);
  assert.match(r.txt, msg);
  assert.ok(!fs.existsSync(path.join(c.dir, 'biblioteca.html')));
});

test('texto da configuração e do esquema não vira HTML', t => {
  const c = caso(t, (cfg, esq) => { cfg.titulo = '<img src=x>'; tabela(esq, 'livro').description = '</script><script>alert(1)</script>'; });
  assert.equal(rodar('gerar', c.arq).cod, 0);
  assert.doesNotMatch(c.html(), /<img src=x>|<script>alert/);
});

test('corrige a descrição de uma coluna e recusa coluna inexistente', t => {
  const c = caso(t, cfg => { cfg.tabelas.livro.descricoes = { ano: 'Ano corrigido.' }; });
  assert.equal(rodar('gerar', c.arq).cod, 0);
  assert.equal(dados(c.html()).tabelas.livro.colunas.find(x => x.n === 'ano').desc, 'Ano corrigido.');
  const d = caso(t, cfg => { cfg.tabelas.livro.descricoes = { anno: 'x' }; });
  assert.match(rodar('gerar', d.arq).txt, /a coluna anno não existe/);
});

test('avisa que não desenha a relação entre duas externas', t => {
  const c = caso(t, cfg => { cfg.tabelas.autor.externa = cfg.tabelas.livro_autor.externa = true; delete cfg.relacoes['autor>livro_autor']; });
  const r = rodar('gerar', c.arq);
  assert.equal(r.cod, 0, r.txt);
  assert.match(r.txt, /duas tabelas externas: autor>livro_autor/);
});

test('duas relações entre as mesmas tabelas levam a coluna na chave', t => {
  const c = caso(t, (cfg, esq) => { const e = tabela(esq, 'emprestimo'); e.columns.push({ name: 'fiador_id', type: 'integer', nullable: true }); e.foreign_keys.push({ columns: ['fiador_id'], ref_schema: 'public', ref_table: 'leitor', ref_columns: ['id'] }); });
  const r = rodar('gerar', c.arq);
  assert.match(r.txt, /leitor>emprestimo:leitor_id/);
  assert.match(r.txt, /leitor>emprestimo:fiador_id/);
});

test('iniciar cria o esqueleto e não sobrescreve', t => {
  const c = caso(t), novo = path.join(c.dir, 'novo.diagrama.json'), esq = path.join(c.dir, 'schema.json');
  assert.equal(rodar('iniciar', esq, novo, 'livro*', 'autor').cod, 0);
  assert.deepEqual(Object.keys(ler(novo).tabelas), ['livro', 'livro_autor', 'autor']);
  assert.equal(rodar('gerar', novo).cod, 1);
  assert.equal(rodar('gerar', '--rascunho', novo).cod, 0);
  assert.match(rodar('iniciar', esq, novo, '*').txt, /já existe/);
});

test('posicionar grava as posições e não muda o desenho', t => {
  const c = caso(t, cfg => { for (const x of Object.values(cfg.tabelas)) { delete x.coluna; delete x.y; } });
  rodar('gerar', c.arq); const antes = c.html();
  assert.equal(rodar('posicionar', c.arq).cod, 0);
  assert.ok(Object.values(ler(c.arq).tabelas).every(x => Number.isInteger(x.coluna) && Number.isInteger(x.y)));
  rodar('gerar', c.arq); assert.equal(c.html(), antes);
});
