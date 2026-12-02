# Narração

Leia antes de fazer um vídeo narrado. O vídeo `meu-video.html` é narrado quando existe `meu-video-falas.js` na mesma pasta: o `build.mjs` cuida do resto.

## Arquivos

| Arquivo | Quem escreve | Conteúdo |
| --- | --- | --- |
| `meu-video-falas.js` | você | `window.FALAS = { id: 'texto', ... }`, na ordem em que é falado, e `window.PRONUNCIA = [[de, para]]`. |
| `meu-video-voz.js` | `voz.mjs` | Duração de cada fala, já sem o silêncio das pontas. Versione este arquivo: a página abre e se monta sem gerar a voz. |
| `tmp/voz/*.wav` | `voz.mjs` | Cache do áudio, com chave pelo hash de motor, voz, velocidade e texto. Só falas novas ou alteradas são sintetizadas de novo. |
| `<saida>.vtt` | `build.mjs` | Legenda WebVTT ao lado do MP4. |

## Comandos

```bash
node voz.mjs estimar meu-video   # durações estimadas (caracteres/15 + 0,2 s), sem áudio: para montar o roteiro antes da síntese
node voz.mjs gerar meu-video     # sintetiza o que falta e grava meu-video-voz.js (o build já roda isto)
node build.mjs meu-video         # voz, trilha, mixagem, quadros, MP4 e legenda
```

## Motores

| `VOZ_MOTOR` | Como funciona | Requisito |
| --- | --- | --- |
| `edge` (padrão) | Vozes neurais da Microsoft pelo serviço on-line do Edge, com o pacote Python `edge-tts`. | `python -m pip install --user edge-tts`, ou `--target .tools/py` na pasta do vídeo (ou o `PYTHONPATH` apontando para onde ele está), e acesso à internet. |
| `azure` | Serviço de Fala do Azure: as mesmas vozes, com uso licenciado. | `AZURE_SPEECH_KEY` e `AZURE_SPEECH_REGION`. |
| `sapi` | Voz instalada no Windows, sem rede. Soa mais robótica. | A voz em português instalada em Configurações › Hora e idioma › Fala. |

- **Voz:** a padrão é `pt-BR-FranciscaNeural`. Outras em pt-BR: `pt-BR-ThalitaMultilingualNeural` (feminina) e `pt-BR-AntonioNeural` (masculina). Para trocar, defina `VOZ_NOME`.
- **Velocidade:** defina `VOZ_VELOCIDADE`, por exemplo `-5%`.
- **Python:** defina `PYTHON` se o executável não for `python` (Windows) ou `python3` (outros).
- **Privacidade:** o `edge` e o `azure` enviam o texto das falas a um serviço on-line. Se o texto tiver algo que não pode sair da máquina, use o `sapi` ou pergunte à pessoa antes.
- **Rede corporativa:** o `voz.mjs` injeta o `truststore`, para o TLS ser validado pelos certificados do sistema. Isso faz o `edge-tts` funcionar atrás de proxy com inspeção de TLS.
- **Sem motor:** sem um motor funcionando, o build para na síntese. Para montar e revisar o roteiro antes, use `estimar` e os stills.

## Escrever as falas

- Use só informação da fonte da verdade. A narração afirma regras, então cada frase precisa ter de onde sair.
- Escreva frases curtas, de até umas 20 palavras, com uma ideia por fala. Use voz ativa e fale com quem assiste ("você").
- Cada fala costuma acompanhar uma tela ou um destaque. Uma fala longa demais deixa a imagem parada.
- Use os mesmos nomes da tela: se o botão diz "Abrir chamado", a fala diz "Abrir chamado".
- Para uma pausa no meio de uma frase, como entre os itens de uma lista, divida-a em falas (`pagina`, `pagina2`...) e dê o intervalo no roteiro: `N.fala('pagina2', N.agora()+.8)`.
- Use `PRONUNCIA` para siglas, nomes próprios e pausas que a voz erra. Por exemplo, `['TCMRio', 'TCM Rio']`, ou `['seis, como ', 'seis; como, ']`, em que o `;` força a pausa. A legenda usa o texto original.
- Depois de gerar, ouça a faixa de voz (`tmp/<video>-voz.wav`) ou trechos do vídeo final. Corrija a pronúncia antes de entregar.

## Linha do tempo

O roteiro não usa tempos fixos. Ele chama `narracao()` e agenda as falas com `fala(id, min)`, e todos os outros tempos saem de `FT[id]`, `fim(id)` e `em(id, palavra)`. A API está na seção 8 de `roteiro.md`, e o exemplo completo em `assets/exemplo/exemplo-narrado.html`.

## Mixagem

O `build.mjs` faz a mixagem assim:

1. A voz é posta em cada instante exportado, e o RMS dos trechos falados vai a −18 dBFS, com limitador suave nos picos.
2. A trilha entra 10 dB abaixo e abaixa mais quando há voz (sidechain).
3. No vídeo narrado, a bateria fica leve: sem chimbal nem palmas, com o bumbo em 0,55.

A legenda divide as falas longas em blocos de até 84 caracteres (cerca de duas linhas), cortados de preferência na pontuação, com tempo proporcional aos caracteres.
