# tcmrio-diagrama-banco

Skill para o **Claude Code** e o **GitHub Copilot** (CLI e VS Code) que transforma um conjunto de tabelas numa **página HTML interativa e didática**: um diagrama que explica o modelo de dados, e não só o desenha.

**Veja o exemplo:** o esquema [`exemplo/schema.json`](exemplo/schema.json) e a configuração [`exemplo/biblioteca.diagrama.json`](exemplo/biblioteca.diagrama.json) geraram a página [`exemplo/biblioteca.html`](exemplo/biblioteca.html). O GitHub mostra o código do HTML; para ver a página, baixe o arquivo e abra no navegador. O banco do exemplo é fictício.

## O que a página traz

1. **Diagrama**: tabelas em faixas coloridas por área, com nome amigável e nome físico, chaves e relações com cardinalidade. Linha cheia é FK do banco; tracejada é relação que só o código conhece.
2. **Roteiros**: passo a passo dos processos do sistema, acendendo as tabelas que cada etapa usa.
3. **Painel**: ao clicar em uma tabela, o que ela guarda, com quem se liga e todas as colunas.
4. **Ideias e cuidados**: o que muda a forma de ler o modelo e o que costuma causar erro.

É um arquivo só, sem nada externo: funciona offline, no computador e no celular. O endereço guarda a tabela aberta (`pagina.html#exemplar`), então dá para enviar o link direto para ela.

## O que é automático e o que não é

| Parte | De onde vem |
|---|---|
| Colunas, tipos, chaves, relações, cardinalidades, contagens | Do `schema.json`, conferidas a cada geração |
| Posição dos cartões e traçado das linhas | Do script, com ajuste manual opcional |
| Nomes amigáveis, áreas, frases, roteiros, ideias e cuidados | Do agente, que lê o código e a documentação do projeto |

O script recusa a página se um texto citar tabela, coluna ou relação que não existe. Ele não sabe se a frase está certa: **revise os textos** com quem conhece o negócio.

## Requisitos

- Node 18 ou mais novo. Não há dependências para instalar.
- Um `schema.json` do banco, no formato da skill `database-documentation` (PostgreSQL, MySQL, SQL Server e SQLite). Sem ele, a skill monta um a partir do DDL, das migrations ou do ORM.

## Instalação

O script instala nas duas pastas de skills pessoais: `~/.claude/skills` (Claude Code e Copilot do VS Code) e `~/.agents/skills` (Copilot CLI e Copilot do VS Code).

**Windows:**

```powershell
git clone <endereço deste repositório>
cd skills\tcmrio-diagrama-banco
.\instalar.ps1
```

Se o PowerShell bloquear o script, rode `powershell -ExecutionPolicy Bypass -File .\instalar.ps1`.

**macOS e Linux:**

```sh
git clone <endereço deste repositório>
cd skills/tcmrio-diagrama-banco
sh instalar.sh
```

Depois, abra uma sessão nova.

| Windows | macOS e Linux | Efeito |
|---|---|---|
| `-Vincular` | `--vincular` | Cria links para esta pasta em vez de copiar. Assim, um `git pull` aqui já atualiza a skill. |
| `-Projeto <pasta>` | `--projeto <pasta>` | Instala só em `<pasta>/.claude/skills`. A skill vai junto com o projeto, para todos que o clonarem. |

## Uso

```text
/tcmrio-diagrama-banco docs/db/schemas/pedidos.svg
```

Também funciona em linguagem natural: "faz uma página didática das tabelas de pedidos". No Copilot CLI, cite a skill no meio do pedido: "Use a skill /tcmrio-diagrama-banco para…".

A skill grava dois arquivos: a página `.html` e a configuração `.diagrama.json`. Versione os dois. Quando o banco mudar, atualize o `schema.json` e gere de novo.

Para fixar caminhos, cores e fonte de um projeto, crie na raiz dele um `tcmrio-diagrama-banco.config.md`. O formato está em [`SKILL.md`](skills/tcmrio-diagrama-banco/SKILL.md).

### Sem o agente

O gerador também roda sozinho:

```sh
node skills/tcmrio-diagrama-banco/scripts/gerar.mjs gerar exemplo/biblioteca.diagrama.json
```

Os campos da configuração estão em [`references/formato.md`](skills/tcmrio-diagrama-banco/references/formato.md).

## Limites

- Funciona bem até umas 25 tabelas por página. Acima disso, divida por módulo e ligue as páginas pelas tabelas externas.
- Não lê o banco ao vivo: a página vale para a data do `schema.json`.
- Os rótulos fixos da página são em português, e só há tema claro.

## Testes

```sh
node --test tests/gerar.test.mjs
```
