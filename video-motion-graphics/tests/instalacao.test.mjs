import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const repo = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const nome = 'video-motion-graphics';
const windows = process.platform === 'win32';
const ps = windows ? 'powershell.exe' : 'pwsh';
const sh = process.env.TEST_SH || (windows
  ? path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Git', 'bin', 'bash.exe')
  : 'sh');
const copilot = windows ? 'copilot.exe' : 'copilot';
const disponivel = (comando, args) => spawnSync(comando, args, { timeout: 15000 }).status === 0;
const psQuote = texto => `'${texto.replaceAll("'", "''")}'`;
const shellPath = caminho => windows ? caminho.replaceAll('\\', '/') : caminho;

const instaladores = [
  {
    nome: 'PowerShell', disponivel: disponivel(ps, ['-NoProfile', '-Command', '$PSVersionTable.PSVersion']),
    arquivo: 'instalar.ps1', copilot: '-Copilot', projeto: '-Projeto', vincular: '-Vincular',
    executar(f, args, env) {
      const comando = `Set-Variable -Name HOME -Value ${psQuote(f.home)} -Force; & ${psQuote(path.join(f.repo, this.arquivo))} ${args.map(a => a.startsWith('-') ? a : psQuote(a)).join(' ')}`;
      return spawnSync(ps, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', comando], { env, encoding: 'utf8', timeout: 30000 });
    },
  },
  {
    nome: 'POSIX', disponivel: disponivel(sh, ['-c', 'exit 0']),
    arquivo: 'instalar.sh', copilot: '--copilot', projeto: '--projeto', vincular: '--vincular',
    executar(f, args, env) {
      return spawnSync(sh, [shellPath(path.join(f.repo, this.arquivo)), ...args.map(shellPath)], {
        env: { ...env, HOME: shellPath(f.home), COPILOT_HOME: shellPath(env.COPILOT_HOME || '') },
        encoding: 'utf8', timeout: 30000,
      });
    },
  },
];

function fixture(t) {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'video-skill-test-'));
  t.after(() => fs.rmSync(raiz, { recursive: true, force: true }));
  const f = {
    repo: path.join(raiz, 'repositorio com espacos'),
    home: path.join(raiz, 'usuario com espacos'),
    projeto: path.join(raiz, 'projeto com espacos'),
    copilotHome: path.join(raiz, 'copilot separado'),
  };
  for (const pasta of [f.repo, f.home, f.projeto]) fs.mkdirSync(pasta, { recursive: true });
  for (const arquivo of ['instalar.ps1', 'instalar.sh']) fs.copyFileSync(path.join(repo, arquivo), path.join(f.repo, arquivo));
  f.origem = path.join(f.repo, 'skills', nome);
  fs.cpSync(path.join(repo, 'skills', nome), f.origem, { recursive: true });
  // Isola a instalacao do navegador, ffmpeg e servicos de voz.
  fs.writeFileSync(path.join(f.origem, 'scripts', 'ambiente.mjs'), 'console.log("Ambiente de teste");\n');
  f.env = { ...process.env, HOME: f.home, COPILOT_HOME: '', COPILOT_SKILLS_DIRS: '', NO_COLOR: '1' };
  return f;
}

function instalar(instalador, f, args, env = f.env) {
  const r = instalador.executar(f, args, env);
  assert.ifError(r.error);
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
}

function conferirCopia(f, destino) {
  assert.equal(fs.lstatSync(destino).isSymbolicLink(), false);
  assert.deepEqual(fs.readdirSync(destino, { recursive: true }).sort(), fs.readdirSync(f.origem, { recursive: true }).sort());
  for (const arquivo of ['SKILL.md', path.join('assets', 'motion.css'), path.join('scripts', 'engine.js')]) {
    assert.deepEqual(fs.readFileSync(path.join(destino, arquivo)), fs.readFileSync(path.join(f.origem, arquivo)));
  }
}

for (const instalador of instaladores) {
  test(instalador.nome, { skip: !instalador.disponivel && 'Shell nao disponivel' }, async t => {
    await t.test('mantem Claude como padrao sem alterar o Copilot', t => {
      const f = fixture(t);
      const marcador = path.join(f.home, '.copilot', 'preservar.txt');
      fs.mkdirSync(path.dirname(marcador), { recursive: true });
      fs.writeFileSync(marcador, 'preservar');
      instalar(instalador, f, []);
      conferirCopia(f, path.join(f.home, '.claude', 'skills', nome));
      assert.equal(fs.readFileSync(marcador, 'utf8'), 'preservar');
    });

    await t.test('instala Copilot pessoal completo sem alterar o Claude', t => {
      const f = fixture(t);
      const marcador = path.join(f.home, '.claude', 'preservar.txt');
      fs.mkdirSync(path.dirname(marcador), { recursive: true });
      fs.writeFileSync(marcador, 'preservar');
      instalar(instalador, f, [instalador.copilot]);
      conferirCopia(f, path.join(f.home, '.copilot', 'skills', nome));
      assert.equal(fs.readFileSync(marcador, 'utf8'), 'preservar');
    });

    await t.test('respeita COPILOT_HOME e substitui uma copia anterior', t => {
      const f = fixture(t);
      const env = { ...f.env, COPILOT_HOME: f.copilotHome };
      const destino = path.join(f.copilotHome, 'skills', nome);
      instalar(instalador, f, [instalador.copilot], env);
      fs.writeFileSync(path.join(destino, 'obsoleto.txt'), 'remover');
      instalar(instalador, f, [instalador.copilot], env);
      conferirCopia(f, destino);
      assert.equal(fs.existsSync(path.join(f.home, '.copilot')), false);
    });

    await t.test('instala Copilot no projeto mesmo com COPILOT_HOME definido', t => {
      const f = fixture(t);
      instalar(instalador, f, [instalador.copilot, instalador.projeto, f.projeto], { ...f.env, COPILOT_HOME: f.copilotHome });
      conferirCopia(f, path.join(f.projeto, '.github', 'skills', nome));
      assert.equal(fs.existsSync(f.copilotHome), false);
      assert.equal(fs.existsSync(path.join(f.projeto, '.claude')), false);
    });

    await t.test('mantem o destino de projeto do Claude sem a opcao Copilot', t => {
      const f = fixture(t);
      instalar(instalador, f, [instalador.projeto, f.projeto]);
      conferirCopia(f, path.join(f.projeto, '.claude', 'skills', nome));
      assert.equal(fs.existsSync(path.join(f.projeto, '.github')), false);
    });

    await t.test('vincula, atualiza e troca por copia sem apagar a origem', {
      skip: windows && instalador.nome === 'POSIX' && 'Links POSIX devem ser testados no macOS/Linux; no Windows, use -Vincular',
    }, t => {
      const f = fixture(t);
      const args = [instalador.copilot, instalador.projeto, f.projeto];
      const destino = path.join(f.projeto, '.github', 'skills', nome);
      instalar(instalador, f, [...args, instalador.vincular]);
      assert.equal(fs.realpathSync(destino), fs.realpathSync(f.origem));
      fs.writeFileSync(path.join(f.origem, 'atualizacao.txt'), 'nova versao');
      assert.equal(fs.readFileSync(path.join(destino, 'atualizacao.txt'), 'utf8'), 'nova versao');
      instalar(instalador, f, [...args, instalador.vincular]);
      assert.equal(fs.readFileSync(path.join(f.origem, 'atualizacao.txt'), 'utf8'), 'nova versao');
      instalar(instalador, f, args);
      conferirCopia(f, destino);
      assert.equal(fs.existsSync(path.join(f.origem, 'SKILL.md')), true);
    });

    await t.test('recusa projeto inexistente sem instalar na pasta pessoal', t => {
      const f = fixture(t);
      const r = instalador.executar(f, [instalador.copilot, instalador.projeto, path.join(f.projeto, 'inexistente')], f.env);
      assert.ifError(r.error);
      assert.notEqual(r.status, 0);
      assert.equal(fs.existsSync(path.join(f.home, '.copilot')), false);
    });
  });
}

const instalador = instaladores.find(i => i.disponivel);
test('Descoberta pelo Copilot CLI', {
  skip: (!instalador || !disponivel(copilot, ['--version'])) && 'Copilot CLI ou shell nao disponivel',
}, async t => {
  for (const pessoal of [true, false]) {
    await t.test(pessoal ? 'pessoal em COPILOT_HOME' : 'projeto em .github', t => {
      const f = fixture(t);
      const env = { ...f.env, COPILOT_HOME: f.copilotHome };
      instalar(instalador, f, [instalador.copilot, ...(pessoal ? [] : [instalador.projeto, f.projeto])], env);
      const r = spawnSync(copilot, ['skill', 'list', '--json'], { cwd: f.projeto, env, encoding: 'utf8', timeout: 60000 });
      assert.ifError(r.error);
      assert.equal(r.status, 0, r.stderr);
      const skill = JSON.parse(r.stdout).find(s => s.name === nome);
      assert.ok(skill, r.stdout);
      assert.equal(skill.enabled, true);
      const destino = pessoal ? path.join(f.copilotHome, 'skills', nome) : path.join(f.projeto, '.github', 'skills', nome);
      assert.equal(fs.realpathSync(skill.path), fs.realpathSync(destino));
    });
  }
});
