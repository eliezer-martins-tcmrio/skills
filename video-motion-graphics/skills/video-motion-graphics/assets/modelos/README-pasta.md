# Vídeos tutoriais de NOME DO SISTEMA

Vídeos em motion graphics (MP4 1920×1080, 30 fps) com trilha original e efeitos sonoros gerados em código e, nos narrados, voz neural com legenda. Feitos com a skill `video-motion-graphics`. Cada vídeo é uma página HTML com um roteiro declarativo, renderizada quadro a quadro no Chromium headless e montada com o ffmpeg. Por isso, qualquer vídeo pode ser regerado.

## Vídeos

| Vídeo | Página | Narrado | Duração | Saída |
| --- | --- | --- | --- | --- |
| TÍTULO | `NOME.html` | não | 0:45 | `../../docs/videos/NOME.mp4` |

## Requisitos

- Node 22 ou mais novo (não há `npm install`).
- Chrome, Edge ou Chromium. Para usar outro, defina `CHROME`.
- ffmpeg com libx264: `python -m pip install --target .tools imageio-ffmpeg` nesta pasta, ou defina `FFMPEG`.
- Só para os narrados: `python -m pip install --target .tools/py edge-tts` nesta pasta, e internet.

Confira tudo com `node ambiente.mjs`.

## Gerar

```bash
node build.mjs            # todos os vídeos desta pasta
node build.mjs NOME       # um vídeo
node conferir.mjs ../../docs/videos/NOME.mp4
```

O caminho de cada MP4 está em `videos.json`. Um vídeo de 1 minuto leva de 2 a 4 minutos.

## Mudar um vídeo

- **Texto da tela, passo ou etiqueta:** edite `NOME.html` e revise com `node render.mjs stills 2,8,15 NOME.html` (tempos do vídeo final, já com as pausas). Os quadros vão para `stills/`.
- **Fala:** edite `NOME-falas.js`. O build sintetiza só as falas novas, e os tempos acompanham a nova duração.
- **Tempo:** os tempos do roteiro não contam as pausas de leitura (`holds`). Trocas de tela, cliques e entradas de etiqueta ficam na grade de 0,5 s. O `render.mjs` avisa quando algo sai dela.

## Recapturar as telas

- **Sem login:** `node capturar.mjs capturas-NOME.json`. As medidas saem em `tmp/medidas-capturas-NOME.json`.
- **Com login:** `node server.mjs`, cole o `snap.js` no console do navegador logado e rode `await __snap('nome-da-tela', { pasta: 'NOME', trocas: [...] })` em cada tela. Depois, `node shoot.mjs NOME` e `node measure.mjs NOME`.

Capture só no ambiente de testes, troque os dados pessoais por fictícios e abra cada PNG para conferir antes do build.

Telas montadas à mão (estado que o sistema não reproduz): NENHUMA.

## Arquivos

| Caminho | Conteúdo |
| --- | --- |
| `*.html` | Um roteiro por vídeo. |
| `*-falas.js`, `*-voz.js` | Falas dos narrados e as durações geradas (versionadas). |
| `shots/<vídeo>/` | Telas capturadas (PNG em 2×). |
| `brand/`, `fonts/`, `motion.css` | Identidade visual do TCMRio. |
| `engine.js`, `*.mjs`, `snap.js` | O motor e o pipeline, copiados da skill. |
| `tmp/`, `stills/`, `captures/`, `.tools/` | Gerados; fora do Git. |
