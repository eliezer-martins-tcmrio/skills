# Modelos

## Para pedir um vídeo

| Modelo | Para quê |
| --- | --- |
| [`pedido-de-video.md`](pedido-de-video.md) | O que levar ao Claude Code ou Copilot: assunto, público, fonte da verdade, telas, narração, logo da unidade e onde salvar. Preencha, salve no projeto e peça "faça o vídeo descrito em ...". |
| [`roteiro.md`](../skills/video-motion-graphics/assets/modelos/roteiro.md) | O formato do roteiro que a skill mostra para aprovação. Também serve para escrever o roteiro você mesmo e entregá-lo pronto. |

## Para a pasta do vídeo no projeto

Ficam dentro da skill, porque o agente os copia ao preparar a pasta. Servem também para quem quer gerar vídeos sem um agente.

| Modelo | Para quê |
| --- | --- |
| [`video.html`](../skills/video-motion-graphics/assets/modelos/video.html) | Página de um vídeo só com trilha: passos, telas, destaques, etiquetas, cursor, selo de sucesso e pausas de leitura, com comentários em cada parte. |
| [`video-narrado.html`](../skills/video-motion-graphics/assets/modelos/video-narrado.html) e [`video-narrado-falas.js`](../skills/video-motion-graphics/assets/modelos/video-narrado-falas.js) | Página de um vídeo narrado e as falas. Os tempos saem da duração de cada fala. |
| [`capturas.json`](../skills/video-motion-graphics/assets/modelos/capturas.json) | Configuração da captura de telas sem login: páginas, recortes, ações, trocas de dados pessoais e medidas. |
| [`videos.json`](../skills/video-motion-graphics/assets/modelos/videos.json) | Onde gravar o MP4 de cada vídeo. |
| [`gitignore`](../skills/video-motion-graphics/assets/modelos/gitignore) | O `.gitignore` da pasta do vídeo (arquivos que o build recria). |
| [`README-pasta.md`](../skills/video-motion-graphics/assets/modelos/README-pasta.md) | O README da pasta do vídeo: lista de vídeos, como gerar, mudar e recapturar. |

Os dois [vídeos de exemplo](../exemplo/) mostram os modelos preenchidos.
