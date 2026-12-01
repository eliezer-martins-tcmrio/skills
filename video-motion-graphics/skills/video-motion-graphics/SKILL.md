---
name: video-motion-graphics
description: Cria vídeos tutoriais e explicativos em motion graphics (MP4 1920×1080) com trilha original sintetizada em código, efeitos sonoros na batida e narração opcional com legenda, a partir de telas reais de um sistema e de cenas desenhadas. Traz um motor pronto (HTML renderizado quadro a quadro no Chromium headless e montado com ffmpeg), sem Remotion, After Effects nem bancos de áudio. Use sempre que pedirem um vídeo tutorial, um vídeo de treinamento ou onboarding, um vídeo que explique uma funcionalidade, um fluxo ou uma regra de um sistema, um vídeo de apresentação de produto ou de portal, ou motion graphics com áudio, mesmo sem a palavra "motion graphics", e também para alterar ou regerar vídeos feitos com este motor. Não serve para editar, cortar ou legendar vídeos já gravados.
---

# Vídeos tutoriais em motion graphics

Esta skill produz vídeos como os tutoriais de um sistema web.

- **Abertura:** título animado palavra por palavra.
- **Passos:** um painel lateral com os passos numerados.
- **Navegador:** um navegador estilizado mostra telas reais com câmera (zoom e rolagem), destaques, etiquetas e cursor com clique.
- **Cenas próprias:** cenas desenhadas para o que não tem tela.
- **Fecho:** um selo de sucesso, a barra de progresso e o encerramento.
- **Som:** uma trilha original de 120 BPM, gerada amostra a amostra, com cliques, pops e whooshes na batida.
- **Narração:** opcional, com voz neural e legenda WebVTT.

Tudo sai de código: a página HTML de cada vídeo é um roteiro declarativo, e `window.render(t)` desenha qualquer instante. Por isso a captura quadro a quadro é determinística e o vídeo pode ser regerado a qualquer momento.

## Arquivos da skill

Estas instruções funcionam no Claude Code e no GitHub Copilot (CLI e VS Code em modo agente). Resolva os caminhos abaixo a partir da pasta que contém este `SKILL.md`, não da pasta atual do projeto nem de um caminho fixo em `~/.claude`. Copie os recursos dessa instalação, inclusive quando vier de um plugin.

Use as ferramentas de arquivos, terminal, perguntas e visualização de imagens disponíveis no agente. Adapte os comandos ao shell local (PowerShell no Windows, shell POSIX no macOS/Linux); o pipeline `node` é o mesmo. Se não puder abrir os PNGs, peça a revisão à pessoa antes do render final e informe essa limitação na entrega.

| Caminho | Conteúdo |
| --- | --- |
| `scripts/` | O pipeline, que vai para a pasta do vídeo no projeto: `engine.js` (motor), `build.mjs`, `render.mjs`, `synth.mjs` (trilha), `voz.mjs` (narração), `cdp.mjs` (Chromium por DevTools Protocol), `capturar.mjs`, `snap.js`, `server.mjs`, `shoot.mjs` e `measure.mjs` (captura), `ambiente.mjs` (confere o ambiente) e `conferir.mjs` (confere o MP4). |
| `assets/motion.css` | Identidade visual do TCMRio, com cores e fontes em variáveis de `:root`. |
| `assets/brand/` | Logos do TCMRio em versão negativa (horizontal com gradiente, sigla, vertical) e o da CPGC, de exemplo de logo de unidade. |
| `assets/fonts/` | Lato e Merriweather (licença OFL), as fontes padrão. |
| `assets/modelos/` | Pontos de partida: `roteiro.md` (o roteiro para aprovação), `video.html` (só trilha), `video-narrado.html` com `video-narrado-falas.js`, `capturas.json`, `videos.json`, `gitignore` e `README-pasta.md` (o README da pasta do vídeo). |
| `assets/exemplo/` | App fictício, configuração de captura e dois roteiros completos: `exemplo.html` (só trilha) e `exemplo-narrado.html`. |
| `references/roteiro.md` | API do `startVideo`, coordenadas, pausas, som e ritmo. Leia antes de escrever um roteiro. |
| `references/captura.md` | Como capturar telas com e sem login, trocando dados pessoais. |
| `references/narracao.md` | Falas, motores de voz, privacidade e mixagem. Leia antes de um vídeo narrado. |

## Fluxo de trabalho

### 1. Entender o pedido

Descubra:

- o que o vídeo ensina e para quem;
- a fonte da verdade das regras (documentos, código, páginas). O vídeo não afirma nada que não esteja nela;
- as telas e o ambiente de onde capturá-las;
- se é narrado;
- a identidade visual: o padrão é a do TCMRio, e só muda se a pessoa pedir. Pergunte se entra o logo de uma unidade;
- onde salvar o MP4.

Se o projeto já tem uma pasta de vídeos com este motor (procure um `engine.js` com `startVideo`), trabalhe nela e siga o README que estiver lá.

### 2. Escrever o roteiro e mostrar antes de produzir

Se a pessoa entregou um pedido preenchido ou um roteiro pronto, parta dele. O roteiro segue o formato de `assets/modelos/roteiro.md` e tem:

- textos da abertura e do encerramento;
- de 3 a 7 passos, cada um com título curto e uma frase;
- a lista de telas, com o que destacar em cada uma;
- as etiquetas, com até uns 35 caracteres;
- as falas, se houver narração;
- de onde sai cada regra dita no vídeo, para quem aprova poder conferir.

Mostre o roteiro à pessoa e espere o ok antes de capturar telas ou renderizar. Mudar texto depois do render custa caro, e capturar telas pode gravar dados no sistema.

### 3. Preparar a pasta do vídeo

O padrão é `tools/video/` no projeto. Copie para ela:

- o conteúdo de `scripts/`;
- `assets/motion.css`;
- as pastas `assets/fonts/` e `assets/brand/`.

O motor já usa a marca do TCMRio: as cores do manual de marca no `motion.css` e, sem `marca.logos` no roteiro, o logo horizontal na abertura e no encerramento e a sigla na assinatura. O logo de uma unidade entra à direita, pelo `marca.logos` (veja `references/roteiro.md`), e vai para `brand/` em versão negativa (clara, para fundo escuro), em SVG ou PNG com fundo transparente. Para outra marca, troque as variáveis de `:root` e os logos. Fontes diferentes precisam ser arquivos locais com licença que permita o uso, declarados em `@font-face`.

Copie `assets/modelos/gitignore` como `.gitignore` da pasta (deixa de fora `tmp/`, `stills/`, `captures/`, `.tools/` e `*.wav`). Para gravar o MP4 em outro lugar, crie um `videos.json` a partir do modelo, como `{ "meu-video": "../../docs/videos/meu-video.mp4" }`. Sem ele, o MP4 vai para `saida/<nome>.mp4`.

O ambiente precisa de:

- **Node 22 ou mais novo**, que já traz `fetch` e `WebSocket`. Não há `npm install`;
- **Chrome, Edge ou Chromium**, encontrados sozinhos. Para usar outro, defina `CHROME`;
- **ffmpeg com libx264**, no `PATH` (`winget install Gyan.FFmpeg`, `brew install ffmpeg` ou `apt install ffmpeg`). Sem permissão para instalar, rode `python -m pip install --target .tools imageio-ffmpeg` na pasta do vídeo, ou defina `FFMPEG`;
- **edge-tts**, só para narração: `python -m pip install --user edge-tts`. Veja `references/narracao.md`.

Rode `node ambiente.mjs` na pasta do vídeo (`--narrado` se o vídeo for narrado). Ele confere tudo isso, as fontes e os logos, e diz como resolver o que faltar. Num ambiente novo, faça também um teste rápido:

1. Copie `scripts/`, `assets/motion.css`, `assets/fonts/`, `assets/brand/` e `assets/exemplo/*` para uma pasta temporária.
2. Rode `node capturar.mjs capturas-exemplo.json`.
3. Rode `node build.mjs exemplo`.

Se sair `saida/exemplo.mp4`, o Chromium e o ffmpeg estão funcionando.

### 4. Capturar as telas

Siga `references/captura.md`.

- **Sem login:** `capturar.mjs` com um JSON de páginas, recortes, ações, trocas de texto e medidas.
- **Com login:** a pessoa cola o `snap.js` no console do navegador logado, e depois roda o `shoot.mjs` e o `measure.mjs`.

Em qualquer caso:

- use um ambiente de testes;
- troque os dados pessoais;
- abra cada PNG para conferir.

### 5. Escrever a página do vídeo

Crie `<nome>.html` na pasta do vídeo a partir de `assets/modelos/video.html` (ou de `video-narrado.html` e `video-narrado-falas.js`, renomeados para `<nome>.html` e `<nome>-falas.js`), seguindo `references/roteiro.md` e os exemplos de `assets/exemplo/`. Os pontos que mais pesam no resultado:

- **Coordenadas medidas, não chutadas:** destaques, etiquetas e cursor usam px CSS da página (largura 1440), copiados das medidas da captura.
- **Tudo na batida:** trocas de tela, cliques, entradas de etiqueta e inícios de fala caem em múltiplos de 0,5 s. O som sai da timeline e fica no ritmo da música.
- **Tempo de leitura:** cada etiqueta e cada texto ficam parados tempo suficiente para serem lidos duas vezes. Nos vídeos só com trilha, isso vem das pausas de leitura (`holds`). Nos narrados, vem das próprias falas.
- **Uma coisa por vez:** um destaque e uma etiqueta de cada vez. A câmera se aproxima do que está sendo explicado e volta ao quadro inteiro na troca de tela.
- **Cena própria para o que não tem tela:** regras, comparações, linhas do tempo e cálculos ficam mais claros desenhados (com `away`, `stageHTML` e `scenes`) do que numa tela cheia de texto.
- **Determinismo:** nada de CSS transitions, `@keyframes`, `setTimeout`, relógio ou `Math.random` no desenho. Tudo é calculado a partir de `t` com `prog` e `kf`, e o acaso vem de `rnd(semente)`.

### 6. Revisar com stills antes do vídeo inteiro

```bash
node render.mjs stills 2,7.5,12,18.5 meu-video.html   # tempos do vídeo final (já com as pausas)
```

Abra cada imagem e procure:

- texto cortado ou mal quebrado;
- etiqueta em cima do que aponta;
- destaque desalinhado do elemento;
- cursor fora do botão no clique;
- tela errada no passo;
- dado pessoal.

Trate todos os avisos que o `render.mjs` imprime (eventos fora da grade, som dentro de pausa, clique sem cursor...). Para achar os instantes, rode `node render.mjs sfx tmp/x.json meu-video.html`: o JSON traz os tempos de cada evento no vídeo final.

### 7. Gerar

```bash
node build.mjs meu-video
```

O build roda nesta ordem:

1. falas (se narrado);
2. eventos de som;
3. trilha;
4. normalização a −15 LUFS;
5. voz e sidechain (se narrado);
6. quadros a 30 fps;
7. MP4 em H.264 (crf 17, BT.709) com AAC de 192 kbps, mais a legenda `.vtt` se narrado.

Um vídeo de 1 minuto leva uns 2 a 4 minutos. Rode em segundo plano se a ferramenta permitir.

### 8. Verificar e entregar

```bash
node conferir.mjs saida/meu-video.mp4 47.5   # a duração esperada (com as pausas) é opcional
```

O `conferir.mjs` confere 1920×1080, 30 fps, H.264, áudio AAC a 48 kHz estéreo, volume integrado perto de −15 LUFS (de −16,5 a −13,5) e, se houver legenda, que nenhum bloco passa do fim do vídeo. Confira você mesmo, nos stills ou em trechos do vídeo, se a legenda acompanha a voz e se nenhuma fala ficou cortada.

Escreva ou atualize o `README.md` da pasta do vídeo, a partir de `assets/modelos/README-pasta.md`: como gerar, como recapturar as telas, como mudar uma fala ou um tempo, e a lista de vídeos. Na entrega, diga o caminho do MP4 (e da legenda), a duração, o tamanho do arquivo e o que ficou sem verificar.

## Problemas comuns

| Sintoma | Causa provável |
| --- | --- |
| `Chromium não encontrado` | Defina `CHROME` com o caminho do executável. |
| `ffmpeg` não encontrado | Instale o ffmpeg no `PATH`, ou o `imageio-ffmpeg` em `.tools`, ou defina `FFMPEG`. |
| `edge-tts falhou` | Pacote ausente, sem internet ou proxy. Veja `references/narracao.md`. Para avançar no roteiro, use `voz.mjs estimar`. |
| Fontes ou logos faltando no vídeo | Faltou copiar `fonts/` ou `brand/`. O `window.ready` não acusa a falta; o `ambiente.mjs` acusa. |
| Tela borrada no zoom | O PNG não está em 2× ou a tela tem `H` errado. |
| Vídeo mais longo que o esperado | As pausas de leitura somam `extra` à duração. |
| Som fora do ritmo | Evento fora da grade de 0,5 s ou dentro de uma pausa. O `render.mjs` avisa. |
