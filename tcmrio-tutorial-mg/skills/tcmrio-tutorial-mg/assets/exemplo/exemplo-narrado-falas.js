/* Narração de exemplo-narrado.html, na ordem em que é falada. Ao mudar um texto, rode o build (ou node voz.mjs gerar
   exemplo-narrado): a duração de cada fala define a linha do tempo do vídeo. */
window.FALAS = {
  abertura: 'Precisa de ajuda do suporte? Veja como abrir um chamado.',
  lista: 'Em Chamados, você vê os pedidos da sua equipe e a situação de cada um.',
  novo: 'Para pedir ajuda, clique em Novo chamado.',
  form: 'Preencha o título, a categoria e a descrição do problema, e clique em Abrir chamado.',
  acompanhar: 'O chamado entra no topo da lista como Aberto, e as atualizações chegam por e-mail.',
  encerramento: 'Pronto. Agora é só acompanhar.',
};
/* grafia usada só na síntese da voz, quando a pronúncia pede (siglas, nomes); a legenda usa o texto acima.
   Exemplo: [['SIGA', 'Siga'], ['CPGC', 'C P G C'], ['seis, como ', 'seis; como, ']] — ';' força uma pausa. */
window.PRONUNCIA = [];
