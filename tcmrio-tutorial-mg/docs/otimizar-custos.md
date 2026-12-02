# Otimizar custos

Este documento traz dicas para gastar menos crédito de IA ao fazer vídeos com a skill, no Claude Code ou no GitHub Copilot.

O que mais pesa no crédito é o número de rodadas de conversa, não o tamanho do vídeo. A cada mensagem, o agente reenvia o contexto inteiro da sessão: as instruções da skill, os arquivos que leu, as imagens que abriu e as respostas dos comandos. Uma rodada no fim de uma sessão longa custa bem mais do que uma no começo. Por isso, a regra geral é **resolver o máximo possível por rodada e abrir uma sessão nova quando o assunto muda**.

## Onde o modelo gasta crédito

- **Leitura:** o `SKILL.md` (cerca de 12 KB), o `references/roteiro.md` (cerca de 15 KB), o `references/captura.md` e, se o vídeo for narrado, o `references/narracao.md` (cerca de 4 KB cada), além dos exemplos e da fonte da verdade das regras.
- **Escrita:** o roteiro para aprovação, a página `<video>.html` e, se o vídeo for narrado, o `<video>-falas.js`. Uma página de vídeo tem poucos KB: o exemplo só com trilha tem 5,8 KB.
- **Imagens:** cada PNG de captura e cada still que o agente abre para conferir entra no contexto, e uma imagem pesa bem mais do que um arquivo de texto do mesmo assunto.
- **Conferência:** ler os avisos do `render.mjs`, a saída do `conferir.mjs` e, no narrado, a legenda.
- **Diagnóstico:** cada tentativa de resolver um erro de ambiente (instalação, proxy, caminho do Chromium) é uma rodada a mais, com o contexto inteiro reenviado.

## O que não gasta crédito do modelo

- **O pipeline:** a captura, a síntese da trilha e da voz, a mixagem, o render dos quadros e a montagem do MP4 (`capturar.mjs`, `synth.mjs`, `voz.mjs`, `render.mjs`, `build.mjs`) rodam na sua máquina. O tempo de render não vira crédito.
- **A voz:** o `edge-tts` é gratuito. O Azure Speech, se você usar, cobra à parte, na conta do Azure.
- **Regerar:** como o vídeo sai de código, regerar o MP4 depois de uma mudança é só rodar `node build.mjs <video>`. Você mesmo pode rodar, sem o agente.

## Onde o custo dispara

- **Ambiente quebrado:** Node antigo, Chromium ou ffmpeg não encontrados, `pip` bloqueado, proxy com inspeção de TLS ou falta de internet levam o agente a várias tentativas de diagnóstico.
- **Texto mudado depois do render:** mudar uma etapa, uma etiqueta ou uma fala desloca a linha do tempo, e os stills precisam ser revistos.
- **Correções em gotas:** mandar um ajuste por mensagem ("aumente a etiqueta", depois "agora a cor", depois "e o tempo do passo 3") multiplica as rodadas.
- **Pedido vago:** sem dizer o público, a fonte da verdade, as telas e onde salvar, o agente pergunta ou procura no projeto, e cada busca entra no contexto.
- **Imagens demais:** pedir stills em muitos instantes, ou capturar telas a mais "para garantir", enche o contexto de imagens.
- **Sessão que não acaba:** fazer vários vídeos, ou alterar um vídeo antigo, na mesma sessão longa faz cada rodada carregar tudo o que veio antes.
- **Pronúncia:** o modelo não ouve o áudio. Se a voz errar uma sigla, você precisa avisar, e cada ajuste vira uma rodada de conversa com regeração.

## Como manter o custo baixo

### Antes de abrir a sessão

- **Prepare o ambiente sozinho.** Rode `node ambiente.mjs` (ou `node ambiente.mjs --narrado`) na pasta do vídeo e resolva o que faltar antes de chamar o agente. O README traz os comandos de instalação de cada requisito.
- **Preencha o [pedido de vídeo](../modelos/pedido-de-video.md).** Público, objetivo, passos, telas, fonte da verdade, narração, logo e onde salvar, tudo de uma vez, evita as perguntas da etapa 1.
- **Aponte a fonte da verdade exata:** o arquivo e a seção (`docs/regulamento.md, seção 4`), e não "as regras estão no repositório".
- **Se já tem o roteiro, entregue-o pronto,** no formato de [`roteiro.md`](../skills/tcmrio-tutorial-mg/assets/modelos/roteiro.md). A skill parte dele.
- **Informe as siglas e os nomes que a voz costuma errar,** como "TCMRio" → "TCM Rio" e nomes de sistemas, para entrarem na `PRONUNCIA` de primeira.

### Na aprovação do roteiro

- **Seja rigoroso nesta etapa.** O roteiro é texto: mudar nele é barato. Depois do render, a mesma mudança custa captura, stills e regeração.
- **Revise de uma vez** os títulos dos passos, as etiquetas, as falas e a lista de telas, e mande todas as correções numa única mensagem.
- **Corte telas que não ensinam nada.** Cada tela a menos é uma captura, uma conferência de imagem e um trecho de roteiro a menos.

### Na captura e na revisão

- **Peça poucos stills,** nos instantes que importam: uma etiqueta por tela, o clique principal e o encerramento. Quatro a seis costumam bastar.
- **Nas telas com login, rode o `snap.js`, o `shoot.mjs` e o `measure.mjs` você mesmo,** como descrito em `references/captura.md`, e entregue os PNGs e as medidas. O agente não precisa acompanhar cada passo.
- **Junte todas as observações dos stills numa mensagem só.** Use o [checklist de revisão](checklist-de-revisao.md) para não lembrar de um problema depois.

### No vídeo narrado

- **Aprove o texto das falas no roteiro.** Uma fala mudada depois do render desloca toda a linha do tempo.
- **Ouça a faixa `tmp/<video>-voz.wav`** e mande todas as correções de pronúncia de uma vez, numa única mensagem.
- **Use `node voz.mjs estimar <video>`** para montar e revisar o roteiro antes de ter um motor de voz funcionando, em vez de pedir ao agente que insista na instalação.

O vídeo narrado custa pouco mais que o só com trilha. A narração acrescenta a leitura do `references/narracao.md` e a escrita do `<video>-falas.js`, que no exemplo tem menos de 1 KB. Em compensação, o tempo do roteiro sai das falas, pelas funções `fala()` e `em()`, e não precisa de ajuste fino das pausas de leitura (`holds`). O roteiro do exemplo narrado tem até menos código que o só com trilha: 4,2 KB contra 5,8 KB.

### Na geração

- **Deixe o build rodar em segundo plano** e não peça ao agente que acompanhe o progresso. Perguntar "já terminou?" é uma rodada a mais.
- **Regere você mesmo** depois de pequenas mudanças que você fez no arquivo: `node build.mjs <video>` e `node conferir.mjs saida/<video>.mp4`.

### Para alterar um vídeo que já existe

- **Abra uma sessão nova** e diga o arquivo e a mudança exata: "no `docs/videos/cadastro-curso.html`, troque a etiqueta do passo 2 por 'Clique em Salvar'". O agente lê só o que precisa.
- **Mudanças de texto simples você mesmo faz:** uma etiqueta, um título ou uma fala ficam no `<video>.html` ou no `<video>-falas.js`. Edite e rode o build.
- **Para mudanças pequenas e bem descritas, um modelo mais barato basta.** Deixe o modelo mais capaz para o roteiro e a página de um vídeo novo.

### Entre vídeos

- **Um vídeo por sessão.** Ao entregar, encerre e comece o próximo numa sessão nova. O README da pasta do vídeo guarda o que a próxima sessão precisa saber.
- **Reaproveite a pasta do vídeo.** Com o motor já copiado e o ambiente conferido, a etapa 3 do fluxo quase não gasta nada.
