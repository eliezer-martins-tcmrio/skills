# Vídeos de exemplo

Dois vídeos sobre o mesmo tema, gerados pela skill a partir de um app fictício de chamados de suporte. Servem para ver o resultado antes de instalar e como referência de roteiro.

| Vídeo | Duração | O que mostra |
| --- | --- | --- |
| [`exemplo.mp4`](exemplo.mp4) | 44 s | Só com trilha: abertura, 4 passos, telas com câmera, destaques, etiquetas, cursor e clique, selo de sucesso, uma cena própria (as etapas do chamado em cartões) e pausas de leitura. |
| [`exemplo-narrado.mp4`](exemplo-narrado.mp4) e [`exemplo-narrado.vtt`](exemplo-narrado.vtt) | 33 s | Narrado, com legenda: os tempos saem das falas, e destaques e cliques acompanham a palavra dita. |

A [`previa.gif`](previa.gif) mostra os primeiros segundos do vídeo só com trilha, e as imagens `.jpg` são as capas usadas no README. O GitHub não toca o MP4 na página: abra o arquivo e use "View raw", ou baixe. Para ver a legenda num player como o VLC, deixe o `.vtt` na mesma pasta do MP4, com o mesmo nome.

## De onde saem

Os arquivos que geram os vídeos estão na skill, em [`skills/video-motion-graphics/assets/exemplo/`](../skills/video-motion-graphics/assets/exemplo/):

| Arquivo | Conteúdo |
| --- | --- |
| `app-exemplo.html` | O app fictício, uma página só, com os estados de lista, formulário e lista com o chamado novo. |
| `capturas-exemplo.json` | A captura das telas: estados, recortes e medidas dos elementos. |
| `exemplo.html` | O roteiro do vídeo só com trilha. |
| `exemplo-narrado.html` e `exemplo-narrado-falas.js` | O roteiro do vídeo narrado e as falas. |

Para gerar de novo, siga "Contribuir" no [README](../README.md#contribuir).
