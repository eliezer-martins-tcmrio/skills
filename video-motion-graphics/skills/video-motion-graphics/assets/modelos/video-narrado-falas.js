/* Narração de NOME.html, na ordem em que é falada. Copie como <nome>-falas.js.
   - Só informação da fonte da verdade (regulamento, manual, código). Uma ideia por fala, até umas 20 palavras.
   - Fale com quem assiste ("você"), em voz ativa, com os mesmos nomes da tela ("clique em Salvar").
   - Ao mudar um texto, rode o build (ou node voz.mjs gerar NOME): a duração de cada fala define a linha do tempo.
   - O texto vai a um serviço on-line de voz (edge-tts). Nada de dado pessoal ou sigiloso aqui. */
window.FALAS = {
  abertura: 'FRASE QUE APRESENTA O ASSUNTO DO VÍDEO.',
  passo1: 'Em NOME DA TELA, você vê O QUE A PRIMEIRA TELA MOSTRA.',
  clique1: 'Para CONTINUAR, clique em NOME DO BOTÃO.',
  passo2: 'O QUE FAZER NA SEGUNDA TELA.',
  passo3: 'O QUE ACONTECE DEPOIS.',
  encerramento: 'Pronto. FRASE CURTA DE FECHAMENTO.',
};
/* Grafia usada só na síntese da voz, quando a pronúncia pede (siglas, nomes); a legenda usa o texto acima.
   ';' força uma pausa. */
window.PRONUNCIA = [
  ['TCMRio', 'TCM Rio'],
];
