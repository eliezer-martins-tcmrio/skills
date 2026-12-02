# tcmrio-tutorial-mg

Skill para o **Claude Code e o GitHub Copilot (CLI e VS Code em modo agente)** que produz **vídeos tutoriais e explicativos em motion graphics** com a identidade visual do TCMRio: telas reais do sistema animadas com câmera, destaques, etiquetas e cursor, trilha original e efeitos sonoros gerados em código e, se você quiser, **narração com legenda**. O resultado é um MP4 1920×1080 pronto para publicar.

Você descreve o vídeo, aprova o roteiro e recebe o MP4. Como tudo sai de um roteiro em código, o vídeo pode ser **gerado de novo** quando a tela ou a regra mudar, sem reeditar nada. E não há música, voz gravada nem imagem de banco: nada com direito autoral de terceiros.

![Prévia: a abertura com o logo do TCMRio e a entrada do primeiro passo, com a tela no navegador](exemplo/previa.gif)

**Veja os exemplos** (o sistema de chamados é fictício). O GitHub não toca o MP4 na página: clique na imagem e use "View raw" ou baixe o arquivo.

| Só com trilha (44 s) | Narrado, com legenda (33 s) |
| --- | --- |
| [![Vídeo de exemplo só com trilha](exemplo/exemplo.jpg)](exemplo/exemplo.mp4) | [![Vídeo de exemplo narrado](exemplo/exemplo-narrado.jpg)](exemplo/exemplo-narrado.mp4) |
| [`exemplo.mp4`](exemplo/exemplo.mp4) | [`exemplo-narrado.mp4`](exemplo/exemplo-narrado.mp4) e [`exemplo-narrado.vtt`](exemplo/exemplo-narrado.vtt) |

## O que o vídeo traz

1. **Abertura:** logo do TCMRio, título animado palavra por palavra e subtítulo.
2. **Passos:** um painel lateral com o número, o título e uma frase de cada passo, de 3 a 7.
3. **Navegador:** as telas reais do sistema, com zoom e rolagem até o que importa, destaques, etiquetas e o cursor clicando.
4. **Cenas próprias:** regras, comparações, linhas do tempo e cálculos desenhados, para o que não tem tela.
5. **Fecho:** selo de sucesso com confetes, barra de progresso dos passos e encerramento com os logos.
6. **Som:** trilha original de 120 BPM e efeitos (clique, pop, whoosh, sino) na batida da música.
7. **Narração (opcional):** voz neural em português e legenda WebVTT ao lado do MP4.

## Requisitos

| O quê | Para quê | Como conseguir |
| --- | --- | --- |
| [Claude Code](https://claude.com/claude-code) **ou** [GitHub Copilot](https://code.visualstudio.com/docs/copilot/customization/agent-skills) | Usar a skill (Copilot CLI ou chat no modo agente do VS Code) | Conta com acesso ao agente escolhido |
| Node 22 ou mais novo | Rodar o motor. Não há `npm install` | [nodejs.org](https://nodejs.org) |
| Chrome, Edge ou Chromium | Desenhar os quadros (headless) | Qualquer um instalado serve |
| ffmpeg com libx264 | Montar o MP4 | `winget install Gyan.FFmpeg` (Windows), `brew install ffmpeg` (macOS), `sudo apt install ffmpeg` (Linux) |
| Python 3 e `edge-tts` | Só para vídeos narrados | `python -m pip install --user edge-tts` |

O instalador confere tudo isso no fim e diz o que falta. Para conferir de novo depois, rode `node` com o caminho de `scripts/ambiente.mjs` dentro da skill instalada (veja os caminhos abaixo).

## Instalação

**Windows:**

```powershell
git clone <endereço deste repositório>
cd tcmrio-tutorial-mg
.\instalar.ps1
```

O padrão continua sendo o Claude Code. **Para o Copilot**, use `.\instalar.ps1 -Copilot`. Se o PowerShell bloquear o script, rode `powershell -ExecutionPolicy Bypass -File .\instalar.ps1 -Copilot` (retire `-Copilot` para o Claude). Para instalar também o ffmpeg e o `edge-tts`, acrescente `-Dependencias`.

**macOS e Linux:**

```sh
git clone <endereço deste repositório>
cd tcmrio-tutorial-mg
sh instalar.sh
```

**Para o Copilot**, use `sh instalar.sh --copilot`. Depois, abra uma sessão nova do agente escolhido.

**Opções do script:**

| Windows | macOS e Linux | Efeito |
| --- | --- | --- |
| `-Copilot` | `--copilot` | Instala para o GitHub Copilot (CLI e VS Code), em vez do Claude Code. |
| `-Vincular` | `--vincular` | Cria um link para esta pasta em vez de copiar. Assim, um `git pull` aqui já atualiza a skill. |
| `-Projeto <pasta>` | `--projeto <pasta>` | Instala em `<pasta>/.claude/skills`, ou em `<pasta>/.github/skills` com a opção Copilot. A skill vai junto com o projeto, para todos que o clonarem. |
| `-Dependencias` | | Instala o ffmpeg (winget) e o `edge-tts` (pip), se faltarem. |

**Atualizar:** rode `git pull` nesta pasta. Se você instalou sem `-Vincular`, rode o script de novo.

### Copilot CLI e VS Code

Exemplos no Windows (as opções podem ser combinadas):

```powershell
.\instalar.ps1 -Copilot -Vincular
.\instalar.ps1 -Copilot -Projeto D:\Projetos\meu-sistema
```

No macOS/Linux: `sh instalar.sh --copilot --vincular` ou `sh instalar.sh --copilot --projeto /caminho/do/projeto`.

| Instalação | Claude Code | GitHub Copilot |
| --- | --- | --- |
| Pessoal | `~/.claude/skills/tcmrio-tutorial-mg` | `~/.copilot/skills/tcmrio-tutorial-mg` |
| No projeto | `.claude/skills/tcmrio-tutorial-mg` | `.github/skills/tcmrio-tutorial-mg` |

No Copilot CLI, se `COPILOT_HOME` estiver definido, a instalação pessoal vai para `<COPILOT_HOME>/skills/tcmrio-tutorial-mg`. O VS Code usa o caminho pessoal padrão; para compartilhar a instalação nesse caso, prefira a opção `-Projeto`/`--projeto`.

O Copilot CLI **não lê `~/.claude/skills`**. Se você já instalou para o Claude, rode novamente com `-Copilot`/`--copilot`; a instalação do Claude não é removida. A pasta inteira é necessária (scripts, fontes, logos e modelos): instalar apenas o `SKILL.md` não basta.

Para verificar no CLI, rode `copilot skill list` e procure `tcmrio-tutorial-mg`. Em uma sessão nova, invoque `/tcmrio-tutorial-mg` ou faça o pedido em linguagem natural. No VS Code, abra o projeto e use o chat no modo agente; confira a skill na lista de comandos `/`. Se faltarem permissões para executar comandos ou abrir imagens, autorize a operação ou faça a revisão manual solicitada pelo agente.

### Como plugin (alternativa)

O repositório também é um marketplace de plugins. O mesmo manifesto `.claude-plugin` é aceito pelo Claude Code e pelo Copilot CLI, sem manter duas cópias da skill.

**Claude Code:**

```text
claude plugin marketplace add <organização>/tcmrio-tutorial-mg
claude plugin install tcmrio-tutorial-mg@tcmrio-tutorial-mg
```

Para atualizar: `claude plugin marketplace update tcmrio-tutorial-mg`.

**Copilot CLI:**

```text
copilot plugin marketplace add <organização>/tcmrio-tutorial-mg
copilot plugin install tcmrio-tutorial-mg@tcmrio-tutorial-mg
```

Abra uma sessão nova após instalar pelo terminal. No Copilot CLI, o comando do plugin pode ser abreviado para `/tcmrio-tutorial-mg`, pois o plugin e a skill têm o mesmo nome.

Para cada agente, use o instalador ou o plugin, não os dois: evita duplicidade. Em repositório privado, a instalação do plugin usa as credenciais do `git` da máquina.

## Uso

Peça em linguagem natural, na pasta do projeto do sistema:

```text
Faça um vídeo tutorial narrado de como cadastrar um curso no sistema, para os servidores que vão usar a
funcionalidade pela primeira vez. As regras estão em docs/regras-cursos.md. Capture as telas no ambiente de
homologação. Salve em docs/videos/cadastro-curso.mp4.
```

Ou chame direto: `/tcmrio-tutorial-mg vídeo de apresentação do novo portal`. Para pedidos maiores, preencha o [pedido de vídeo](modelos/pedido-de-video.md) e peça "faça o vídeo descrito em docs/videos/pedido-cursos.md". Mais exemplos, inclusive para alterar um vídeo que já existe, em [docs/prompts-de-exemplo.md](docs/prompts-de-exemplo.md).

Ao ser chamada, a skill:

1. lê a fonte da verdade (documentos, código, páginas) e escreve o **roteiro**: abertura, passos, telas, destaques, etiquetas, falas e de onde sai cada regra;
2. **mostra o roteiro e espera o seu ok**. Revise aqui: mudar texto depois do render custa caro;
3. prepara a pasta do vídeo no projeto (padrão `tools/video/`) com o motor, a marca e os modelos;
4. captura as telas no ambiente de testes, trocando os dados pessoais por fictícios;
5. escreve a página do vídeo e revisa quadros soltos (stills) antes de gerar o vídeo inteiro;
6. gera o MP4 (um vídeo de 1 minuto leva de 2 a 4 minutos) e confere formato, volume e legenda;
7. entrega o caminho do MP4, a duração, o tamanho e o que ficou sem verificar.

A pasta do vídeo fica versionada no projeto: roteiro, falas, telas e um README. Quando o sistema mudar, peça "recapture as telas do vídeo X e gere de novo".

### Telas com login

Quando a tela exige login, a skill **nunca recebe a sua senha**. Ela sobe um servidor local e pede que você, já logado no seu navegador, cole um script no console e rode um comando em cada tela. O script copia a página (com os dados pessoais trocados) para a máquina, e a skill gera as imagens a partir dessa cópia.

### Narração

- A voz padrão é a `pt-BR-FranciscaNeural`, do serviço de vozes neurais do Edge (pacote `edge-tts`). Outras: `pt-BR-AntonioNeural` (masculina) e `pt-BR-ThalitaMultilingualNeural`. Peça "com voz masculina" ou defina `VOZ_NOME`.
- **O texto das falas vai para um serviço on-line da Microsoft.** Não ponha nas falas nada que não possa sair da máquina. Para uso licenciado, há o Azure Speech (`VOZ_MOTOR=azure`); sem rede, a voz do Windows (`VOZ_MOTOR=sapi`), que soa mais robótica.
- Siglas e nomes que a voz erra se corrigem só na pronúncia, sem mudar a legenda: por exemplo, TCMRio vira "TCM Rio".

## Personalizar

- **Logo da unidade:** peça "com o logo da minha unidade à direita" e indique o arquivo, em versão negativa (clara, para fundo escuro), SVG ou PNG com fundo transparente. O logo da CPGC está na skill como exemplo.
- **Endereço na barra do navegador:** vem do roteiro (`marca.host`); diga qual mostrar.
- **Voz e velocidade:** `VOZ_NOME` e `VOZ_VELOCIDADE` (por exemplo, `-5%`).
- **Outra marca:** troque as cores em `:root` no [`motion.css`](skills/tcmrio-tutorial-mg/assets/motion.css) e os logos em [`assets/brand/`](skills/tcmrio-tutorial-mg/assets/brand/). O motor não tem cor fixa.

A identidade segue o manual de marca do TCMRio (v2, dez/2022): o azul predomina, a areia é a cor secundária e o coral aparece só em detalhes. Títulos em Lato, texto em Merriweather.

| Variável | Cor | Uso |
| --- | --- | --- |
| `--primaria` | `#083050` azul-escuro | Fundo, etiquetas, cursor |
| `--acento` | `#3499B8` azul-claro | Palavra em destaque, destaques, progresso |
| `--secundaria` | `#CBBB85` areia-claro | Rótulos, números, kicker |
| `--destaque` | `#F26651` coral | Ícone das etiquetas e âncoras |

## Gerar sem um agente

O motor é independente da skill. Para gerar ou regerar um vídeo à mão:

```sh
# numa pasta nova, com os arquivos da skill
cp skills/tcmrio-tutorial-mg/scripts/* skills/tcmrio-tutorial-mg/assets/motion.css minha-pasta/
cp -r skills/tcmrio-tutorial-mg/assets/fonts skills/tcmrio-tutorial-mg/assets/brand minha-pasta/
cp skills/tcmrio-tutorial-mg/assets/modelos/video.html minha-pasta/meu-video.html
cd minha-pasta
node ambiente.mjs                     # confere o ambiente
node capturar.mjs capturas.json       # captura as telas (modelo em assets/modelos/capturas.json)
node render.mjs stills 2,8,15 meu-video.html
node build.mjs meu-video              # gera saida/meu-video.mp4
node conferir.mjs saida/meu-video.mp4
```

A API completa do roteiro está em [`references/roteiro.md`](skills/tcmrio-tutorial-mg/references/roteiro.md), e o funcionamento do motor em [docs/como-funciona.md](docs/como-funciona.md). Sem nenhuma instalação, há também um [prompt que descreve a técnica](docs/prompt-sem-skill.md) para recriá-la do zero em outra ferramenta.

## Cuidados

- **Ambiente de testes.** As telas vêm de desenvolvimento ou homologação, com usuário de teste: salvar, enviar e aprovar no tutorial gravam dados de verdade. Nunca capture produção.
- **Dados pessoais.** Nomes, matrículas, CPFs e e-mails reais são trocados por fictícios antes da captura. Mesmo assim, abra as telas e confira.
- **Fonte da verdade.** O vídeo afirma regras. Confira no roteiro de onde sai cada uma e peça para revisar quem é dono da regra.
- **Revisão humana.** Use o [checklist de revisão](docs/checklist-de-revisao.md) antes de publicar.
- **Acessibilidade.** Publique o vídeo narrado com a legenda `.vtt`. No vídeo só com trilha, ponha um resumo dos passos em texto na mesma página.
- **Créditos de IA.** O que mais gasta crédito são as rodadas de correção. Veja como reduzi-las em [otimizar custos](docs/otimizar-custos.md).

## Problemas comuns

| Sintoma | O que fazer |
| --- | --- |
| `Chromium não encontrado` | Instale o Chrome ou o Edge, ou defina `CHROME` com o caminho do executável. |
| `ffmpeg` não encontrado | `winget install Gyan.FFmpeg` e abra um terminal novo, ou defina `FFMPEG`. |
| `edge-tts falhou` | Pacote ausente, sem internet ou proxy. `python -m pip install --user edge-tts`. Atrás de proxy com inspeção de TLS, o script já usa os certificados do sistema. |
| Fonte diferente no vídeo | Faltou a pasta `fonts/` ao lado do `motion.css`. O `ambiente.mjs` acusa. |
| Logo não aparece | Faltou a pasta `brand/`. O `ambiente.mjs` acusa. |
| Tela borrada no zoom | A captura não está em 2× ou a altura `H` da tela no roteiro está errada. |
| Vídeo mais longo que o esperado | As pausas de leitura somam tempo. É de propósito: dá tempo de ler. |

## Estrutura do repositório

```text
tcmrio-tutorial-mg/
├── skills/tcmrio-tutorial-mg/     a skill
│   ├── SKILL.md                      as instruções
│   ├── scripts/                      o motor e o pipeline (engine.js, build.mjs, render.mjs, synth.mjs, voz.mjs...)
│   ├── assets/
│   │   ├── motion.css                a identidade visual do TCMRio
│   │   ├── fonts/                    Lato e Merriweather (OFL)
│   │   ├── brand/                    logos do TCMRio e da CPGC, em versão negativa
│   │   ├── modelos/                  roteiro, páginas de vídeo, falas, captura, README da pasta
│   │   └── exemplo/                  app fictício e os roteiros dos dois vídeos de exemplo
│   └── references/                   roteiro, captura e narração, em detalhe
├── modelos/                          pedido de vídeo e o índice de todos os modelos
├── exemplo/                          os vídeos de exemplo gerados, a legenda e as imagens
├── docs/
│   ├── prompts-de-exemplo.md         pedidos que funcionam bem
│   ├── checklist-de-revisao.md       antes de aprovar e de publicar
│   ├── otimizar-custos.md            como gastar menos crédito de IA
│   ├── como-funciona.md              o motor por dentro
│   └── prompt-sem-skill.md           a técnica descrita em texto, para usar sem a skill
├── .claude-plugin/                   manifesto de plugin e de marketplace
├── instalar.ps1                      instalação no Windows
└── instalar.sh                       instalação no macOS e no Linux
```

## Contribuir

As instruções da skill ficam em `skills/tcmrio-tutorial-mg/SKILL.md` e o motor em `scripts/`. Depois de mudar algo, gere de novo os dois exemplos e compare com os anteriores:

```sh
mkdir -p /tmp/exemplo && cd /tmp/exemplo
cp <repo>/skills/tcmrio-tutorial-mg/scripts/* <repo>/skills/tcmrio-tutorial-mg/assets/motion.css .
cp -r <repo>/skills/tcmrio-tutorial-mg/assets/fonts <repo>/skills/tcmrio-tutorial-mg/assets/brand .
cp <repo>/skills/tcmrio-tutorial-mg/assets/exemplo/* .
node capturar.mjs capturas-exemplo.json
node build.mjs
node conferir.mjs saida/exemplo.mp4 && node conferir.mjs saida/exemplo-narrado.mp4
```

Copie os MP4 e a legenda para `exemplo/` e atualize as imagens de capa. Mantenha o `SKILL.md` curto (menos de 500 linhas) e explique o porquê das regras: a skill funciona melhor quando o modelo entende o motivo de cada instrução. Rode `claude plugin validate .` antes de publicar uma versão e suba a `version` em `.claude-plugin/plugin.json`.

Para alterações nos instaladores, rode `node --test tests/instalacao.test.mjs`. Os testes usam pastas temporárias, sem alterar suas skills pessoais. No Windows, precisam do PowerShell; para testar também o instalador POSIX, use o Bash do Git for Windows (ou defina `TEST_SH` com o caminho de um shell POSIX).

## Créditos

- **Fontes:** Lato e Merriweather, sob a [SIL Open Font License 1.1](skills/tcmrio-tutorial-mg/assets/fonts/OFL-Lato.txt).
- **Logos:** do TCMRio e da CPGC, propriedade do Tribunal de Contas do Município do Rio de Janeiro. Use-os só em materiais do Tribunal, conforme o manual de marca.
- **Trilha, efeitos e motor:** gerados em código neste repositório, sem material de terceiros.
