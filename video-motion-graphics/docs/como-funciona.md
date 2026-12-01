# Como funciona

Este documento é para quem quer entender o motor ou mexer nele. Para só usar a skill, o [README](../README.md) basta.

## A ideia

Cada vídeo é uma página HTML de 1920×1080. A página declara o roteiro (passos, telas, destaques, etiquetas, cursor, cenas) e chama `startVideo()`, do `engine.js`. O motor monta a cena e expõe `window.render(t)`, que desenha o instante `t` a partir do zero, como uma função pura do tempo.

Como o desenho não depende de relógio, animação CSS ou acaso, o `render.mjs` pode pedir quadro a quadro (0, 1/30, 2/30 s...), fotografar cada um e mandar para o ffmpeg. O mesmo roteiro sempre gera o mesmo vídeo, e qualquer mudança é só editar o HTML e gerar de novo.

```text
 roteiro <nome>.html ──► engine.js ──► window.render(t), window.SFX, window.DURATION
        │                                   │                │
        │                         render.mjs (Chromium       render.mjs sfx
        │                         headless, CDP, 30 fps)     │
        │                                   │                ▼
 <nome>-falas.js ──► voz.mjs ───────────────┼──────────► synth.mjs (trilha e efeitos)
 (se narrado)        (edge-tts)             │                │
                                            ▼                ▼
                                   quadros JPEG ──► ffmpeg ◄── áudio (−15 LUFS, voz e sidechain)
                                                      │
                                                      ▼
                                         <nome>.mp4 (H.264, AAC) e <nome>.vtt
```

## Peças

| Arquivo | Papel |
| --- | --- |
| `engine.js` | O motor: cena, câmera das telas, destaques, etiquetas, cursor, selo de sucesso, cenas próprias, pausas de leitura, eventos de som e avisos do roteiro. |
| `motion.css` | A identidade visual: variáveis de cor e fonte em `:root` e o estilo de cada peça. |
| `cdp.mjs` | Cliente mínimo do Chrome DevTools Protocol, por WebSocket nativo do Node. Também acha o Chromium e o ffmpeg. |
| `render.mjs` | Modos `stills` (JPEGs para revisão), `sfx` (exporta os eventos de som) e `video` (quadros para o ffmpeg). |
| `synth.mjs` | Gera a trilha e os efeitos amostra a amostra, a 48 kHz, a partir dos eventos. |
| `voz.mjs` | Sintetiza as falas (com cache), mede a duração de cada uma, monta a faixa de voz e escreve a legenda. |
| `build.mjs` | Roda tudo na ordem: falas, eventos, trilha, normalização, mixagem, quadros e MP4. |
| `capturar.mjs` | Captura páginas sem login em PNG 2×, com recortes, ações, trocas de texto e medidas. |
| `snap.js`, `server.mjs`, `shoot.mjs`, `measure.mjs` | Captura de páginas com login, a partir do navegador da própria pessoa. |
| `ambiente.mjs`, `conferir.mjs` | Conferem o ambiente e o MP4 final. |

Nenhum deles usa pacote npm: só o Node 22+, um Chromium instalado e o ffmpeg.

## Tempo

- **Batida:** a trilha tem 120 BPM, uma batida a cada 0,5 s. Trocas de tela, cliques, etiquetas e inícios de fala caem na batida, e os efeitos sonoros saem da própria timeline. Por isso o som fica no ritmo sem ajuste manual.
- **Pausas de leitura:** nos vídeos só com trilha, `holds: [[a, b, extra]]` estica o trecho `a..b` do roteiro em `extra` segundos, desacelerando e voltando ao ritmo suavemente. O roteiro é escrito sem as pausas, e o motor converte os tempos.
- **Narração:** nos narrados, os tempos saem das falas. `fala(id)` agenda cada fala na batida seguinte à anterior, e `em(id, 'palavra')` dá o instante em que a palavra é dita, para o destaque aparecer junto. Quando um texto muda, o vídeo inteiro acompanha.

## Som

- **Trilha:** Am–F–C–G, com pad, arpejo, baixo e bateria que entra em camadas, sidechain no bumbo, reverb e saturação suave. A bateria fica leve nos vídeos narrados.
- **Efeitos:** clique, pop na entrada das etiquetas, whoosh nas trocas de tela e um sino no selo de sucesso.
- **Mixagem:** a trilha é normalizada a −15 LUFS. Com voz, a trilha entra 10 dB abaixo e abaixa mais quando alguém fala.

## Marca

O `motion.css` traz as cores do manual de marca do TCMRio (v2, dez/2022) e as fontes Lato e Merriweather. O `engine.js` usa por padrão os logos do TCMRio de `brand/` (`MARCA_PADRAO`): o horizontal com gradiente na abertura e no encerramento, a sigla na assinatura durante os passos. Cada roteiro pode acrescentar o logo da unidade com `marca.logos`.

Para outra marca, troque as variáveis de `:root` no `motion.css` e os logos. O resto do motor não tem cor fixa.

## Para mexer no motor

1. Edite os arquivos em `skills/video-motion-graphics/`.
2. Gere de novo os dois exemplos (veja "Contribuir" no README) e compare os stills e o vídeo com os anteriores.
3. Atualize `references/roteiro.md` se mudou alguma opção do `startVideo`.

As regras do motor que não podem quebrar:

- nada de CSS transitions, `@keyframes`, `setTimeout`, `Date` ou `Math.random` no desenho; o acaso vem de `rnd(semente)`;
- tudo que aparece na tela é calculado a partir de `t` com `prog` e `kf`;
- eventos de som na grade de 0,5 s e fora das pausas de leitura.
