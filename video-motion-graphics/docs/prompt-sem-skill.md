# Prompt para gerar vídeos sem a skill

Este prompt descreve a técnica da skill em texto, para recriá-la do zero sem instalar nada: em outra ferramenta de IA, num ambiente em que a skill não pode ser instalada, ou para entender como o motor funciona. Ele não traz o código: o modelo escreve o motor a partir da descrição, então leva mais tempo e o resultado varia de uma vez para outra. Com a skill instalada, prefira a skill.

Para usar, copie o texto entre as marcas de início e fim, preencha o **Briefing** e cole numa sessão nova, na raiz do projeto. A identidade visual já vem preenchida com a do TCMRio; os logos estão em [`skills/video-motion-graphics/assets/brand/`](../skills/video-motion-graphics/assets/brand/) e as fontes em [`assets/fonts/`](../skills/video-motion-graphics/assets/fonts/).

<!-- ==================== INÍCIO DO PROMPT ==================== -->

Quero que você produza um vídeo tutorial em motion graphics com trilha sonora, efeitos sonoros e, se o briefing pedir, narração com legenda. Faça tudo com código seu, do zero. Não use skills, plugins, Remotion, After Effects, Lottie, GSAP, nem Puppeteer ou Playwright como dependência. Também não use músicas, sons, vozes gravadas ou imagens de banco. O vídeo sai de uma página HTML desenhada quadro a quadro num Chromium headless e é montado com ffmpeg.

## Briefing

```
Tema: o que o vídeo ensina, em uma frase
Público: quem assiste e o que já sabe
Fonte da verdade: documentos, código ou páginas de onde saem as regras (o vídeo não afirma nada que não esteja lá)
Passos: de 3 a 7, cada um com um título curto (até 4 palavras) e uma frase
Telas: endereço do ambiente de desenvolvimento ou homologação, usuário de teste e lista das telas, na ordem
Dados a trocar nas telas: nomes, matrículas, e-mails, CPFs → valores fictícios
Narração: não | sim (voz, tom, texto ou tópicos)
Identidade visual: TCMRio (manual de marca v2). O azul predomina, a areia é secundária e o coral só aparece em detalhes.
  primária (fundo) #083050, primária 2 #184E6C, acento #3499B8, acento 2 #27708E,
  secundária #CBBB85, secundária 2 #B5A163, secundária escura #91782E, destaque #F26651.
  Títulos em Lato, texto corrido em Merriweather (TTF locais, licença OFL).
  Logos negativos: logo_tcmrio_horizontal_negativo_gradiente.png (abertura e encerramento) e
  logo_tcmrio_sigla_negativo.png (assinatura durante os passos); logo da unidade, se houver, à direita.
Duração alvo: em segundos
Saída: caminho do MP4
```

## Como trabalhar

1. Leia a fonte da verdade e escreva o roteiro: textos da abertura e do encerramento, título e frase de cada passo, lista de telas com o que destacar em cada uma, etiquetas (até uns 35 caracteres cada) e, se houver narração, as falas. Me mostre o roteiro e espere meu ok antes de capturar telas ou renderizar.
2. Monte o pipeline descrito abaixo numa pasta própria (padrão: `tools/video/`).
3. Capture as telas e escreva a página do vídeo. Gere stills e revise-os. Só depois renderize o vídeo inteiro.
4. Verifique o resultado e me entregue o caminho do MP4, a duração e o que você não conseguiu verificar.

O ambiente precisa de:

- Node 22 ou mais novo, que já traz `fetch` e `WebSocket`;
- Chrome, Edge ou Chromium instalado;
- ffmpeg com libx264. Se não estiver no PATH, instale o binário do pacote Python `imageio-ffmpeg` com `python -m pip install --target .tools imageio-ffmpeg` e procure-o em `.tools/imageio_ffmpeg/binaries/`;
- `edge-tts`, só se houver narração: `python -m pip install --target .tools/py edge-tts`.

Nada de `npm install`.

## Arquivos

| Arquivo | Função |
| --- | --- |
| `cdp.mjs` | Abre o Chromium headless e expõe um cliente mínimo do DevTools Protocol, `send()` e `waitEvent()`, por WebSocket. Também localiza o Chrome e o ffmpeg, com override pelas variáveis `CHROME` e `FFMPEG`. |
| `engine.js` | Motor genérico. `startVideo(roteiro)` monta a cena e expõe `window.render(t)`, `window.DURATION`, `window.SFX` e `window.ready`. |
| `motion.css` | Identidade visual: fontes locais (`@font-face` com TTF de licença livre), variáveis de cor e estilos de cada peça da cena. |
| `<video>.html` | Roteiro de um vídeo: arrays declarativos (`STEPS`, `SCREENS`, `RINGS`, `CHIPS`, `CURSOR`, `CLICKS`) e a chamada a `startVideo`. |
| `render.mjs` | Modos `stills`, `sfx` e `video`. |
| `synth.mjs` | Trilha e efeitos sonoros, gerados amostra a amostra. |
| `voz.mjs` | Narração: síntese, durações, faixa de voz e legenda. Só se houver narração. |
| `build.mjs` | Pipeline completo de um ou de todos os vídeos. |
| Scripts de captura | Geram as telas em `shots/` (ver seção 6). |
| `brand/` | Fontes e logos. |
| `README.md` | Como gerar, recapturar e alterar. |

## 1. Render determinístico

A página expõe `window.render(t)`, que desenha do zero o instante `t`, em segundos, como uma função pura do tempo. É isso que permite capturar quadro a quadro sem pular nem repetir nada.

- Não use CSS transitions, `@keyframes`, `setTimeout`, `requestAnimationFrame` dirigindo a animação, `Date` ou `performance.now()` dentro do render, nem `Math.random`. Para aleatoriedade, use um PRNG com semente fixa.
- Cada elemento recebe `opacity` e `transform` calculados a partir de `t`. Fora da sua janela de tempo, fica com `display: none`.
- Crie estes helpers: `clamp`, `lerp`, as easings (out e in cúbicos, io cúbico, expo, back e quint), `prog(t, a, b, ease)`, que vai de 0 a 1 entre `a` e `b`, e `kf(t, keys)`, com keyframes no formato `[[tempo, valor ou array, ease do trecho que chega a essa chave]]`.
- Além de `render`, a página expõe `window.DURATION`, `window.SFX` (eventos de som e parâmetros da trilha, já no tempo do vídeo) e `window.ready`, que espera `document.fonts.ready` e o `decode()` de todas as imagens.
- Prévia: aberta no navegador, a página toca em loop no relógio real. Com `?t=12`, fica parada no segundo 12. Com `?render`, não anima sozinha, porque é o modo de captura.
- Separe o motor do roteiro: o motor é genérico, e cada vídeo é uma página HTML que só declara o roteiro.

## 2. A cena (1920×1080)

### Composição

- **Fundo:** gradiente de 135° da cor primária escura para um tom um pouco mais claro. Por cima, um grafismo vetorial discreto: duas curvas grandes em SVG, com opacidade entre 10% e 55%, que ondulam devagar com o seno do tempo.
- **Abertura (0 a 4 s):**
  - logos nos cantos superiores;
  - kicker em caixa alta, na cor secundária, com espaçamento largo entre as letras, que se fecha ao entrar;
  - título enorme (120 px, peso 900). As palavras sobem de trás de uma máscara (`overflow: hidden`), uma a cada 0,11 s, com ease expo. A palavra marcada com `*` sai na cor de destaque;
  - subtítulo na fonte serifada.

  O bloco sai entre 3,2 e 3,9 s, subindo e encolhendo um pouco.
- **Painel de passos:** fica à esquerda (x ≈ 110, largura 480) e tem:
  - número gigante (170 px), só com contorno;
  - rótulo "Passo 2 de 5" em caixa alta;
  - título de 56 px;
  - frase de 21 px na fonte do texto, com as palavras-chave em branco;
  - barrinha que cresce.

  As peças entram escalonadas, de 0,15 a 0,7 s depois do início do passo, e saem subindo.
- **Navegador:** fica à direita (1160×769, em x = 670, y = 118). A moldura é clara, com três bolinhas e uma barra de endereço. A cada tela nova, a URL é digitada, com cursor piscando. O navegador entra entre 3,5 e 4,7 s, vindo da direita com perspectiva (rotateY de −24° a 0, ease expo). Depois, balança de leve (`sin(v * 0.6) * 1.2°` em rotateY), para não parecer congelado.
- **Barra de progresso:** um segmento por passo, sob o navegador. Os segmentos se preenchem com o tempo, e o rótulo do passo ativo fica em branco.
- **Encerramento:** primeiro, o navegador sai girando e encolhendo. Em seguida, entram o kicker, o título com a mesma máscara da abertura, o subtítulo, pílulas com os passos e os logos. Nos últimos 0,6 s, tudo some num fade.

### Telas e câmera

- As telas são reais, capturadas com 1440 px CSS de largura em escala 2×, para aguentar o zoom. A escala base de exibição é `1160 / 1440`.
- Cada tela tem a sua câmera, com keyframes `[tempo, [cx, cy, zoom]]` em coordenadas da página e limitada às bordas da imagem. Com zoom 1, a largura inteira aparece. Entre 1,4 e 2, a câmera aproxima do que importa.
- A troca de tela é feita com fade e um leve deslocamento. Para mais ênfase, use um véu branco rápido (clarão) ou uma rolagem rápida com blur.
- Quando o clique só muda o estado da mesma página, troque a imagem no instante do clique (`swap`), sem trocar de tela nem redigitar a URL.

### Anotações

Todas as anotações usam coordenadas da página e são convertidas pela câmera do momento.

- **Destaque (ring):** retângulo com borda de 3 px na cor de acento clara, com halo e brilho. Entra com ease back (escala de 1,12 para 1) e pulsa 1,2%.
- **Etiqueta (chip):** caixa escura com texto branco em negrito e um ícone quadrado de um caractere na cor de destaque. Um ponto âncora, também na cor de destaque, se liga à borda mais próxima da etiqueta por um fio que cresce quando ela entra.
- **Cursor:** seta SVG que segue um trajeto por keyframes, com ease io. No instante do clique, encolhe 18% e solta duas ondas concêntricas, defasadas 0,12 s.
- **Selo de sucesso:** tela clara sobre o navegador, com:
  - círculo em gradiente, com o check desenhado por `stroke-dashoffset`;
  - título e frase;
  - dois anéis que se expandem;
  - confetes com física simples: velocidade inicial tirada do PRNG e gravidade.
- **Cenas próprias:** às vezes a ideia não tem tela (uma regra, uma comparação, uma linha do tempo, um cálculo). Nesse caso, o navegador sai de cena (`away: [[a, b]]`) e uma cena desenhada em HTML/SVG ocupa o mesmo lugar, com cards, ícones de traço e destaques que acendem um por vez. Cada página pode registrar funções `scene(t)`, chamadas a cada quadro.

## 3. Tempo, batida e pausas de leitura

- A música tem 120 BPM, ou seja, uma batida a cada 0,5 s. Todo evento importante cai num múltiplo de 0,5 s: troca de tela, clique, entrada de etiqueta, whoosh e início de fala.
- Escreva primeiro o roteiro sem pausas. Depois, acrescente as pausas de leitura `holds: [[a, b, extra]]`: o trecho `a..b` do roteiro passa a durar `extra` segundos a mais no vídeo. A animação desacelera e volta ao ritmo num cosseno elevado, sem tranco:

  ```js
  // tempo do roteiro T -> tempo do vídeo
  W(T) = T + Σ extra * (u - sin(2πu) / (2π)),  com u = clamp((T - a) / (b - a))
  ```

- `render(v)` acha `t = W⁻¹(v)` por bisseção e desenha o roteiro no instante `t`. O fundo, o balanço do navegador, a pulsação dos destaques e os confetes usam `v`, para a tela continuar viva durante a pausa.
- Todos os tempos exportados em `window.SFX` passam por `W`.
- Use `extra` múltiplo de 0,5 e não ponha som dentro de `a..b`, para a música continuar na batida.
- Ponha a pausa no trecho em que a etiqueta já entrou e ainda não começou a sair, de `a + 0,45` a `b − 0,25`, de preferência com a câmera parada.
- Cuide do ritmo: cada etiqueta e cada texto de passo fica parado na tela o tempo de ser lido duas vezes, sem pressa.

## 4. Trilha e efeitos sonoros (`synth.mjs`)

Gere tudo amostra a amostra em Float32, a 48 kHz e em estéreo, e grave um WAV PCM de 16 bits. O ruído vem de um PRNG com semente fixa. Os filtros são biquads (passa-baixa, passa-alta e passa-faixa, pelas fórmulas do RBJ). O script lê o JSON exportado de `window.SFX`.

### Música

A harmonia segue Am–F–C–G, com um acorde por compasso de 2 s, alinhada para cair em C na entrada da bateria. As camadas:

- **Pad:** três dentes de serra por nota, desafinadas em −8, 0 e +8 cents e abertas no estéreo, com um passa-baixa que abre durante a abertura e depois "respira" com um seno.
- **Arpejo:** pluck em semicolcheias (onda de pulso com envelope rápido e filtro com envelope), alternando o pan, com delay pingue-pongue de 0,375 s.
- **Baixo:** colcheias na fundamental, com oitava em algumas, feitas de dente de serra filtrada mais um seno.
- **Bateria:**
  - bumbo (seno que cai de 155 para 45 Hz, mais um clique de ruído) em toda batida, a partir do fim da abertura;
  - chimbal (ruído com passa-alta em 7,5 kHz) no contratempo;
  - chimbal duplo e palmas nos tempos 2 e 4, entrando mais tarde, para dar crescendo;
  - pratos nas viradas e subidas de ruído (risers) antes delas;
  - respiros antes de um momento de destaque: o bumbo e o baixo param por meia batida.
- **Sidechain:** o pad, o arpejo e o baixo abaixam 55% a cada bumbo e voltam em cerca de 90 ms.
- **Final:** no `hit` do encerramento, entram o bumbo, o prato, um sub-grave descendente e o acorde final (C add9), que decai até o fim.
- **Mixagem:**
  - reverb tipo Freeverb (8 filtros pente e 4 passa-tudo) por envio;
  - passa-alta em 28 Hz;
  - saturação suave por `tanh`;
  - fade de entrada e de saída;
  - normalização de pico.

  Depois, aplique `loudnorm=I=-15:TP=-1.2:LRA=9` no ffmpeg.

Estes parâmetros vêm do roteiro, em `sfx.music`:

| Parâmetro | O que define |
| --- | --- |
| `duration` | Duração da trilha. |
| `breaths` | Respiros da bateria. |
| `hatsFrom`, `doubleHatsFrom` e `clapsFrom` | Quando cada camada entra. `null` deixa a camada de fora. |
| `kick` | Ganho do bumbo. |
| `crashes` | Pratos. |
| `risers` | Subidas antes das viradas. |

### Efeitos

Os tempos dos efeitos saem das próprias listas da timeline: se um clique muda no roteiro, o som acompanha.

| Efeito | Como é feito | Quando toca |
| --- | --- | --- |
| click | Senos curtos em 3,2 kHz, 1,7 kHz e 170 Hz, mais um estalo de ruído. | Em cada clique. A 35% do volume, nos hovers. |
| pop | Seno que sobe de 600 para 1500 Hz em 40 ms. | Na entrada de cada etiqueta. |
| whoosh | Ruído passa-faixa que varre de 300 Hz a 3,5 kHz até o instante central e depois cai, passando da esquerda para a direita. | Nas trocas de tela. A 55% do volume, nos movimentos de câmera. |
| chime | Quatro sinos (C6, E6, G6 e C7) em arpejo de 0,125 s. | No selo de sucesso. |

## 5. Narração (só se o briefing pedir)

### Falas

- As falas ficam em `<video>-falas.js`, no formato `window.FALAS = { id: 'texto', ... }`, na ordem em que são ditas.
- `window.PRONUNCIA = [[de, para]]` guarda grafias usadas só na síntese, como siglas soletradas ou `;` para forçar uma pausa. A legenda usa o texto original.

### Síntese

- `voz.mjs gerar <video>` sintetiza cada fala com o `edge-tts`. Por padrão, usa a voz `pt-BR-FranciscaNeural`, com velocidade +0%.
  - O áudio fica em cache, com um hash de motor, voz, velocidade e texto como chave.
  - Cada fala é convertida para WAV a 48 kHz, mono, sem o silêncio das pontas (`silenceremove` e `areverse`, duas vezes).
  - O script grava `<video>-voz.js` com a duração de cada fala. Esse arquivo é versionado, para a página abrir sem gerar a voz.
- `voz.mjs estimar <video>` grava durações estimadas (número de caracteres / 15, mais 0,2 s), para montar o roteiro antes da síntese.
- Deixe o motor configurável por variável de ambiente. Além do `edge-tts`, ofereça o Azure Speech (com chave) e a SAPI do Windows (sem rede).
- Numa rede corporativa com inspeção de TLS, injete o `truststore` antes de chamar o `edge-tts`.
- O `edge-tts` envia o texto a um serviço on-line. Use só texto que possa sair da máquina.

### Linha do tempo

A linha do tempo sai das falas, com duas funções:

- `fala(id, min)`: a fala começa na batida seguinte ao fim da anterior, com pelo menos 0,3 s de intervalo, e nunca antes de `min`;
- `em(id, palavra)`: estima o instante em que a palavra é dita (início + duração × posição do caractere / tamanho do texto) e arredonda para a batida.

Destaques, etiquetas, trocas de tela e passos se apoiam nesses instantes. Assim, quando um texto muda, tudo continua acompanhando a voz. Para pôr uma pausa no meio de uma frase, como entre os itens de uma lista, divida-a em falas seguidas.

### Mixagem e legenda

- `voz.mjs mixar` coloca cada fala no instante exportado em `window.SFX.voz = [[id, t]]` e leva o RMS dos trechos falados a −18 dBFS, sem compressão. Os picos raros passam por um limitador suave.
- O mesmo passo grava a legenda WebVTT ao lado do MP4. As falas longas viram blocos de até 84 caracteres, cortados de preferência na pontuação, com tempo proporcional aos caracteres.
- Com narração, a bateria fica leve (sem chimbal nem palmas, bumbo em 0,55). A trilha entra 10 dB abaixo da voz e abaixa um pouco mais enquanto alguém fala:

  ```
  [1:a]pan=stereo|c0=c0|c1=c0,asplit=2[v][sc];[0:a]volume=-10dB[m];
  [m][sc]sidechaincompress=threshold=0.02:ratio=2:attack=30:release=500[md];
  [v][md]amix=inputs=2:duration=first:normalize=0,volume=1.5dB,alimiter=limit=0.89:level=false[a]
  ```

## 6. Captura das telas

Use só um ambiente de desenvolvimento ou de homologação, com usuário de teste, porque as ações do tutorial gravam dados de verdade.

- **Páginas sem login:**
  1. Um script CDP abre cada página com viewport de 1440×900 e `deviceScaleFactor: 2`.
  2. O script esconde os selos de ambiente e espera as fontes e as imagens.
  3. Grava os recortes com `Page.captureScreenshot`, usando `captureBeyondViewport: true` e um `clip` que vai do topo de um seletor ao fim de outro.
  4. Grava em JSON as posições (`getBoundingClientRect` mais o scroll) dos elementos que o roteiro vai destacar, para você não chutar coordenadas.
- **Páginas com login:**
  1. Um snippet colado no console do navegador logado troca os textos sensíveis, percorrendo os nós de texto com um TreeWalker.
  2. O snippet grava o valor atual dos campos nos atributos, embute o CSS e as imagens como data URL, remove os scripts e envia o HTML por POST a um servidor local em 127.0.0.1.
  3. Outro script abre esses HTML no headless e gera os PNGs em 2×.
  4. Os recortes ficam definidos num JSON, para não versionar páginas longas inteiras.
- As coordenadas do roteiro ficam sempre em px CSS da página, na largura de 1440.
- Antes de usar uma tela, abra o PNG e confira que não sobrou nenhum dado pessoal real: nome, matrícula, e-mail ou outro.

## 7. Render e montagem

### `render.mjs`

O `render.mjs` não usa bibliotecas: fala com o navegador pelo CDP, por WebSocket nativo.

1. Abre o navegador com `--headless=new --remote-debugging-port=<porta> --user-data-dir=<tmp> --hide-scrollbars --force-color-profile=srgb --font-render-hinting=none`.
2. Pega o `webSocketDebuggerUrl` em `http://127.0.0.1:<porta>/json`.
3. Aplica `Emulation.setDeviceMetricsOverride` com 1920×1080 e escala 1.
4. Navega para `file:///…/<video>.html?render` e espera `window.ready`.
5. Para cada quadro `i`, até `round(DURATION × 30)`:
   1. avalia `render(i / 30)` e espera dois `requestAnimationFrame`;
   2. captura um JPEG com qualidade 95;
   3. escreve o JPEG no stdin de um ffmpeg (`-f image2pipe -framerate 30 -c:v mjpeg -i -`, com saída em libx264 e crf 17), respeitando o evento `drain` do pipe.

Os modos são:

- `stills 1.5,8,20`: gera JPEGs para revisão em `stills/<video>/`;
- `sfx saida.json`: exporta `window.SFX`;
- `video saida.mp4`: gera o vídeo sem áudio.

### `build.mjs <video>`

O build roda nesta ordem:

1. com narração, `voz.mjs gerar`;
2. `render.mjs sfx`;
3. `synth.mjs`;
4. `loudnorm`;
5. com narração, `voz.mjs mixar` e a mixagem com sidechain;
6. `render.mjs video`;
7. o MP4 final:

```
ffmpeg -y -i raw.mp4 -i audio.wav -map 0:v -map 1:a
  -vf scale=in_range=pc:out_range=tv,format=yuv420p
  -c:v libx264 -preset slow -crf 17 -profile:v high
  -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709
  -c:a aac -b:a 192k -shortest -movflags +faststart saida.mp4
```

O pipe MJPEG sai em faixa completa de cor. A conversão para faixa limitada em BT.709 evita cores lavadas ou estouradas nos players.

Ponha `tmp/`, `stills/`, `captures/`, `.tools/` e `*.wav` no `.gitignore`.

## 8. Verificação antes de entregar

1. Gere stills na abertura, no meio de cada passo, no meio de cada pausa de leitura, no selo de sucesso e no encerramento, e abra cada imagem. Procure:
   - texto cortado ou mal quebrado;
   - etiqueta fora do navegador ou em cima do que ela aponta;
   - destaque desalinhado do elemento;
   - cursor fora do botão no clique;
   - tela errada no passo;
   - dado pessoal.
2. Confirme, por script, que todos os eventos de som e inícios de fala estão na grade de 0,5 s antes do warp das pausas.
3. Rode o `ffmpeg -i` no MP4 (o `ffprobe` nem sempre vem junto) e confira:
   - 1920×1080 e 30 fps;
   - duração igual a `DURATION`;
   - áudio AAC a 48 kHz, estéreo.
4. Meça o volume com o filtro `ebur128`. O alvo fica perto de −15 LUFS integrados (de −16,5 a −13,5).
5. Com narração, confira que a legenda acompanha a voz e que nenhuma fala é cortada pelo fim do vídeo.
6. Escreva o `README.md` da pasta: como gerar, como recapturar as telas, como mudar uma fala ou um tempo, e a lista de vídeos.
7. Na entrega, diga o caminho do MP4 (e da legenda, se houver), a duração, o tamanho do arquivo e o que ficou sem verificar.

<!-- ==================== FIM DO PROMPT ==================== -->
