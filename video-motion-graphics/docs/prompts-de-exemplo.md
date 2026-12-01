# Prompts de exemplo

Pedidos que funcionam bem com a skill no Claude Code e no GitHub Copilot (CLI ou VS Code em modo agente). Não precisa citar a skill: o agente pode selecioná-la quando o pedido é um vídeo tutorial ou explicativo. Para chamá-la direto, comece com `/video-motion-graphics`. Como plugin, o nome completo é `/video-motion-graphics:video-motion-graphics`; no Copilot CLI, pode usar a forma curta `/video-motion-graphics`.

Em todos os casos, a skill mostra o roteiro e espera o seu ok antes de capturar telas ou renderizar.

## Vídeo novo

**Tutorial de tela, narrado:**

```text
Faça um vídeo tutorial narrado de como cadastrar um curso no sistema, para os servidores que vão usar a
funcionalidade pela primeira vez. As regras estão em docs/regras-cursos.md. Capture as telas no ambiente de
homologação; eu navego logado quando precisar. Salve em docs/videos/cadastro-curso.mp4.
```

**A partir do pedido preenchido** ([modelo](../modelos/pedido-de-video.md)):

```text
Produza o vídeo descrito em docs/videos/pedido-certidao.md.
```

**Explicação de uma regra, sem tela:**

```text
Vídeo de 40 segundos, só com trilha, explicando o prazo entre duas solicitações, com uma linha do tempo
desenhada. A regra está em docs/regulamento.md, seção 4.
```

**Apresentação de um portal público:**

```text
Vídeo de apresentação do portal de transparência (https://endereco-do-portal), mostrando a busca, os filtros e o
download dos dados. Narrado, até 1 minuto. As páginas são públicas, não precisa de login.
```

**Com o logo da unidade:**

```text
Faça o vídeo com o logo da minha unidade à direita do logo do TCMRio: o arquivo está em
docs/marca/logo-unidade-negativo.svg.
```

**Uma série:**

```text
Quero um vídeo curto por funcionalidade listada em docs/manual.md, seção 2. Comece pelo roteiro de todos, para eu
aprovar de uma vez, e depois produza um por um.
```

## Alterar um vídeo que já existe

O vídeo pode ser regerado a qualquer momento, porque tudo sai do roteiro (`<nome>.html`) e das telas capturadas.

```text
No vídeo de cadastro de curso, troque a fala "lista" por: "Na lista, você vê os cursos já cadastrados e a
situação de cada um." e gere de novo.
```

```text
A tela de solicitação mudou. Recapture as telas do vídeo de evolução e gere de novo, mantendo o roteiro.
```

```text
A etiqueta do passo 2 está passando rápido demais. Dê mais tempo de leitura e me mostre os stills antes de gerar.
```

```text
Gere de novo todos os vídeos de tools/video com a versão nova do motor.
```

## Revisar antes de gerar

```text
Gere só os stills da abertura, do meio de cada passo e do encerramento do vídeo de adesão, para eu revisar.
```

```text
Confira o MP4 de docs/videos/adesao.mp4: formato, volume, legenda e se alguma fala ficou cortada.
```

## O que a skill não faz

- Editar, cortar ou legendar um vídeo já gravado (gravação de tela, reunião, filmagem).
- Gravar a tela em tempo real: as telas são capturadas como imagens e animadas pelo motor.
- Usar músicas, vozes ou imagens de banco: a trilha e os efeitos são gerados em código, e a voz vem de um serviço de síntese.
