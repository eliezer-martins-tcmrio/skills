# Checklist de revisão

Use antes de aprovar o roteiro e antes de publicar o vídeo. A skill confere boa parte disso sozinha, mas quem aprova é você.

## Roteiro

- [ ] Cada regra dita ou escrita no vídeo tem fonte (norma, manual, código). Nada de "geralmente" ou "em breve".
- [ ] Os nomes de telas, botões e campos são os mesmos do sistema ("clique em **Emitir**", não "clique no botão de emitir").
- [ ] De 3 a 7 passos, um assunto por vídeo. Mais que isso, divida em dois.
- [ ] Títulos de passo com até 4 palavras; etiquetas com até ~35 caracteres.
- [ ] Linguagem simples, falando com quem assiste ("você"), sem siglas internas sem explicação.

## Privacidade e ambiente

- [ ] As telas vieram de um ambiente de desenvolvimento ou homologação, com usuário de teste.
- [ ] Nenhum dado pessoal real nas telas: nome, matrícula, CPF, e-mail, telefone, foto. Abra cada PNG em `shots/` e confira.
- [ ] Nenhum dado sigiloso: número de processo restrito, valores, pareceres.
- [ ] Sem selo de ambiente ("DESENVOLVIMENTO", "HOMOLOGAÇÃO"), aviso de cookie ou de sessão nas telas.
- [ ] As falas não têm nada que não possa sair da máquina: o `edge-tts` envia o texto a um serviço on-line da Microsoft.

## Imagem (stills e vídeo)

- [ ] Nenhum texto cortado ou mal quebrado (abertura, passos, etiquetas, encerramento).
- [ ] Cada destaque está em volta do elemento certo, e cada etiqueta aponta para ele sem cobri-lo.
- [ ] O cursor está sobre o botão no instante do clique.
- [ ] A tela mostrada é a do passo descrito no painel lateral.
- [ ] Dá para ler cada etiqueta e cada texto duas vezes antes de sumirem.
- [ ] Logos certos: TCMRio na abertura, no encerramento e na assinatura; o da unidade, se houver, à direita.

## Som

- [ ] Volume perto de −15 LUFS (o `conferir.mjs` mede).
- [ ] Narração: siglas e nomes próprios pronunciados direito (corrija com `PRONUNCIA`).
- [ ] Narração: nenhuma fala cortada no fim e a legenda acompanhando a voz.
- [ ] A música não cobre a voz.

## Arquivo

- [ ] `node conferir.mjs <video.mp4>` sem erros: 1920×1080, 30 fps, H.264, AAC 48 kHz estéreo.
- [ ] Vídeo narrado publicado com a legenda `.vtt` ao lado.
- [ ] Vídeo só com trilha publicado com um resumo dos passos em texto na mesma página, para quem não pode assistir.
- [ ] Roteiro, falas e telas versionados no projeto, para o vídeo poder ser regerado quando o sistema mudar.
