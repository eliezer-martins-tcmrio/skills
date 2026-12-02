# tcmrio-card-tarefa

Skill para o **Claude Code** e o **GitHub Copilot** (CLI e VS Code) que transforma a especificação de uma tarefa, em Markdown, num **card HTML de uma página**: um guia rápido e visual para anexar ao item do quadro (Planner, Jira, Azure Boards) e consultar na planning e no scrum poker.

Em 3 a 5 minutos de leitura, quem nunca viu a tarefa entende o que muda para o usuário, onde mexe no código, o que é difícil e o que fica de fora. Depois, quem implementa usa o card como mapa, e a especificação continua sendo a fonte de verdade.

**Veja o exemplo:** a especificação [`exemplo/tarefas/2026-01-15-tarefa-03-exportar-pedidos-em-csv.md`](exemplo/tarefas/2026-01-15-tarefa-03-exportar-pedidos-em-csv.md) gerou o card [`exemplo/tarefas/cards/tarefa-03-exportar-pedidos-em-csv.html`](exemplo/tarefas/cards/tarefa-03-exportar-pedidos-em-csv.html). O GitHub mostra o código do HTML; para ver o card, baixe o arquivo e abra no navegador. O projeto do exemplo é fictício.

## O que o card traz

1. **Topo**: título, objetivo em linguagem de negócio e os fatos (depende de, anda junto com, tamanho do trabalho, quem usa, dados para testar, branch, referências).
2. **Figura principal**: a imagem que explica a tarefa em 10 segundos. Pode ser o mock da tela com o que muda, o diagrama do fluxo, um exemplo em números ou os passos da rotina.
3. **Resumo**: cinco cartões (o que é, por que, a regra, ponto delicado, pronto quando). É o que o time lê antes de votar.
4. **Regras**: de uma a três seções, cada uma com um visual (tabela de casos, "conta / não conta", diagrama).
5. **O que construir**: por camada, um item por arquivo, e o quadro "Não pode escapar".
6. **Testes**: os cenários agrupados.
7. **Pronto**: a verificação manual e o que fica fora da tarefa.

O card é um arquivo só, sem JavaScript e sem nada externo. Ele funciona no tema claro e no escuro, no computador e no celular, e abre em visualizadores de anexo (SharePoint, Confluence, Drive) e offline. A cor de destaque marca só o que a tarefa acrescenta ou muda.

## Instalação

Você precisa de um destes:

- o [Claude Code](https://claude.com/claude-code) (terminal, app desktop ou extensão de IDE);
- o [GitHub Copilot CLI](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/create-skills);
- o [Copilot do VS Code com Agent Skills](https://code.visualstudio.com/docs/copilot/customization/agent-skills).

O Claude Code e o Copilot CLI procuram as skills pessoais em pastas diferentes. Por isso, o script instala a skill nas duas:

| Pasta | Quem lê |
|---|---|
| `~/.claude/skills` | Claude Code e Copilot do VS Code |
| `~/.agents/skills` | Copilot CLI e Copilot do VS Code |

**Windows:**

```powershell
git clone <endereço deste repositório>
cd tcmrio-card-tarefa
.\instalar.ps1
```

Se o PowerShell bloquear o script, rode `powershell -ExecutionPolicy Bypass -File .\instalar.ps1`.

**macOS e Linux:**

```sh
git clone <endereço deste repositório>
cd tcmrio-card-tarefa
sh instalar.sh
```

Depois, abra uma sessão nova. Num Copilot CLI que já estava aberto, basta `/skills reload`; para conferir, `/skills list` (ou `copilot skill list` no terminal).

**Opções do script:**

| Windows | macOS e Linux | Efeito |
|---|---|---|
| `-Vincular` | `--vincular` | Cria links para esta pasta em vez de copiar. Assim, um `git pull` aqui já atualiza a skill. |
| `-Projeto <pasta>` | `--projeto <pasta>` | Instala só em `<pasta>/.claude/skills`, que o Claude Code e o Copilot (CLI e VS Code) leem. A skill vai junto com o projeto, para todos que o clonarem. |

**Atualizar:** rode `git pull` nesta pasta. Se você instalou sem `-Vincular`, rode o script de novo.

## Uso

No **Claude Code**:

```text
/tcmrio-card-tarefa docs/tarefas/2026-01-15-tarefa-03-exportar-pedidos-em-csv.md
```

Também funciona sem a barra, em linguagem natural: "gera o card da tarefa 3 para a planning". Com vários caminhos, a skill gera um card por especificação.

No **Copilot CLI**, cite a skill com a barra no meio do pedido:

```text
Use a skill /tcmrio-card-tarefa para gerar o card de docs/tarefas/2026-01-15-tarefa-03-exportar-pedidos-em-csv.md
```

Pedir em linguagem natural também funciona, porque o Copilot escolhe a skill pela descrição. Ele pede permissão para gravar o card e para rodar comandos: criar a pasta dos cards, se ela não existir (a ferramenta de gravar arquivos do Copilot não cria pastas), e tirar os screenshots da conferência visual. Sem permissão para comandos, numa pasta de cards que não existe, ele não grava o card.

No **Copilot do VS Code** (modo agente), peça em linguagem natural, com o caminho da especificação.

Ao ser chamada, a skill:

1. lê a especificação, o arquivo de parâmetros do projeto e os documentos de contexto;
2. reproduz nos mocks as telas reais do sistema, a partir do código;
3. gera o card na pasta de saída, com o nome da especificação sem a data (`tarefa-03-exportar-pedidos-em-csv.html`);
4. confere o card contra a especificação e confere o visual em largura de computador e de celular no tema claro (o topo e as seções com figura) e o topo no tema escuro. Para isso, usa o navegador da ferramenta, se houver (como o do app desktop do Claude Code); sem ele, tira screenshots com o Chrome ou o Edge em modo headless. Quando não consegue ver o visual, avisa;
5. informa a figura escolhida e os **pontos ambíguos ou contraditórios da especificação** que encontrou. Vale ler: costumam ser perguntas para a planning.

Cada card leva alguns minutos para ser gerado. Nos testes, foram cerca de 10 minutos no Claude Code, com a conferência visual, e cerca de 4 no Copilot CLI, sem ela. Esses tempos são de antes da conferência enxuta descrita no item 4.

Para gerar vários cards, peça todos de uma vez: depois do primeiro, a skill gera cada um num subagente (ou pede uma sessão nova por card), para o contexto de um card não encarecer os seguintes.

## Configuração por projeto

Os parâmetros de cada projeto ficam num arquivo `tcmrio-card-tarefa.config.md` dentro do próprio projeto, na pasta das especificações ou numa pasta acima dela. A skill usa o mais próximo da especificação, então dá para ter um arquivo por épico.

```markdown
# Parâmetros do tcmrio-card-tarefa

- SAÍDA: docs/tarefas/cards
- CONTEXTO: docs/roadmap.md (fase e dependências de cada tarefa). docs/plano.md (só as seções citadas).
- CARD MODELO:
- OBSERVAÇÕES: Linha do topo "Nome do épico · Tarefa N de T · Sprint X". Use "cliente", nunca "usuário final".
```

| Campo | O que é | Vazio |
|---|---|---|
| SAÍDA | Pasta dos cards | `cards/` ao lado da especificação |
| CONTEXTO | Documentos do quadro geral (roadmap, plano, requisitos), com o que tirar de cada um | Os documentos que a especificação cita |
| CARD MODELO | Card para copiar o estilo | O card de maior número da SAÍDA |
| OBSERVAÇÕES | Regras do projeto: termos, o que não citar, formato do topo e dos fatos, onde estão as telas | O que der para deduzir das instruções do projeto |

O arquivo é opcional. Sem ele, a skill deduz os valores, gera o card e grava o arquivo com o que deduziu, para você revisar. O modelo comentado está em [`modelos/tcmrio-card-tarefa.config.md`](modelos/tcmrio-card-tarefa.config.md), e um exemplo preenchido em [`exemplo/tcmrio-card-tarefa.config.md`](exemplo/tcmrio-card-tarefa.config.md).

## Como escrever a especificação

A skill aceita qualquer especificação em Markdown, mas **o card só mostra o que está nela**: seção que falta vira parte que fica fora do card, e a skill não inventa conteúdo. O card sai mais completo quando a especificação tem:

- objetivo e um exemplo concreto, com dados;
- escopo, com o que inclui e uma tabela do que não inclui;
- regras de negócio, com os casos;
- o que construir, por camada e por arquivo, e a ordem sugerida;
- pontos de atenção;
- testes, verificação manual e critérios de aceite.

O modelo [`modelos/especificacao-da-tarefa.md`](modelos/especificacao-da-tarefa.md) traz essas seções, com um comentário em cada uma dizendo que parte do card ela alimenta.

## Na planning

- **Anexar ao quadro:** suba o HTML para um lugar que o time abre (SharePoint, Confluence, Drive, wiki) e ponha o link no item do quadro, por exemplo com o texto "Especificação".
- **Antes de votar:** leia o topo e o Resumo. O card **não estima** em pontos nem em horas: ele mostra o tamanho do trabalho (as frentes, o que construir, o ponto delicado), e o voto é do time.
- **Especificação mudou:** gere o card de novo; a skill substitui o anterior.

## Personalizar o visual

- O **primeiro card** de um projeto define o estilo. A skill procura a cor da marca no CSS do sistema; se não achar, informe a cor nas OBSERVAÇÕES. Os cards seguintes copiam o `<style>` do anterior, então ficam todos iguais.
- Para mudar o visual de um projeto, edite o `<style>` do card de maior número (ou aponte outro em CARD MODELO): os próximos seguem o novo estilo.
- O estilo base fica em [`skills/tcmrio-card-tarefa/estilo.css`](skills/tcmrio-card-tarefa/estilo.css), e a marcação de cada parte, em [`skills/tcmrio-card-tarefa/esqueleto.html`](skills/tcmrio-card-tarefa/esqueleto.html).

## Limites

- A skill não escreve a especificação nem cria o item no quadro.
- Diagramas e mocks ilustram; em caso de dúvida, vale a especificação. Revise o card antes de levá-lo à planning.
- Projetos com regras próprias de vocabulário ou de conteúdo precisam delas nas OBSERVAÇÕES (ou no `CLAUDE.md`, `AGENTS.md`, `.github/copilot-instructions.md` ou glossário do projeto, que a skill também lê).

## Estrutura do repositório

```text
tcmrio-card-tarefa/
├── skills/tcmrio-card-tarefa/            a skill
│   ├── SKILL.md                      as instruções
│   ├── estilo.css                    o estilo base dos cards
│   └── esqueleto.html                a marcação de cada parte do card
├── modelos/
│   ├── tcmrio-card-tarefa.config.md      modelo comentado dos parâmetros
│   └── especificacao-da-tarefa.md    modelo de especificação
├── exemplo/                          projeto fictício
│   ├── tcmrio-card-tarefa.config.md
│   └── tarefas/
│       ├── 2026-01-15-tarefa-03-exportar-pedidos-em-csv.md
│       └── cards/tarefa-03-exportar-pedidos-em-csv.html
├── instalar.ps1                      instalação no Windows
└── instalar.sh                       instalação no macOS e no Linux
```

## Contribuir

As instruções ficam em `skills/tcmrio-card-tarefa/SKILL.md`. Depois de mudar algo, gere de novo o card do exemplo e compare com o anterior:

```text
/tcmrio-card-tarefa exemplo/tarefas/2026-01-15-tarefa-03-exportar-pedidos-em-csv.md
```

Mantenha o `SKILL.md` curto (menos de 500 linhas) e explique o porquê das regras: a skill funciona melhor quando o modelo entende o motivo de cada instrução.
