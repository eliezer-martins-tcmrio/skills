# Captura das telas

As telas do vídeo são PNGs da aplicação real, com 1440 px CSS de largura em escala 2×. A escala 2× deixa a imagem nítida quando a câmera aproxima. Há dois caminhos de captura. Os dois gravam em `shots/<pasta>/` e dão as medidas que o roteiro usa.

## Antes de capturar

- **Ambiente:** use só um ambiente de desenvolvimento, homologação ou teste, com usuário de teste. Salvar, enviar, aprovar e excluir gravam dados de verdade. Nunca capture produção sem que a pessoa peça e confirme.
- **Dados pessoais:** troque nomes, matrículas, CPFs, e-mails e telefones reais por valores fictícios antes de capturar (`trocas`). Depois, abra cada PNG e confira que não sobrou nada.
- **Elementos estranhos:** esconda os selos de ambiente ("DESENVOLVIMENTO"), banners de cookie e avisos de sessão (`esconder`).
- **Estados:** liste os estados de cada tela que o roteiro precisa (vazio, preenchido, com erro, depois de salvar). Cada estado vira um PNG, e o roteiro troca a imagem com `swap` ou troca de tela.

## Caminho A: `capturar.mjs` (sem login, ou ambiente aberto)

```bash
node capturar.mjs capturas.json
```

```json
{
  "base": "https://localhost:5001",
  "pasta": "shots/meu-video",
  "esconder": [".selo-ambiente"],
  "trocas": [["Nome Real da Pessoa", "Pessoa de Exemplo"], ["901234", "123456"]],
  "paginas": [
    { "url": "/pedidos",
      "recortes": { "p0-lista": [0, 900] },
      "medir": { "novo": "#btn-novo", "linha": "table tbody tr" } },
    { "url": "/pedidos/novo",
      "acoes": ["document.querySelector('#titulo').value = 'Impressora sem toner'"],
      "recortes": { "p1-form": [0, 900], "p1-rodape": ["#acoes", "#acoes"] },
      "medir": { "campo": "input, select, textarea", "salvar": "#salvar" } }
  ]
}
```

- **`base`:** prefixo das URLs relativas. Um caminho de pasta (como `"."`) vira `file://`, relativo ao arquivo de configuração.
- **`acoes`:** expressões JS rodadas depois da carga e antes da captura. Servem para preencher campos, abrir abas, trocar classes ou mostrar um modal. Uma ação que navega para outra página não funciona: use outra entrada em `paginas`.
- **`recortes`:** `{saida: [início, fim]}`.
  - O início é `0` ou um seletor; o recorte começa no topo dele.
  - O fim é um seletor (o recorte vai até a base dele) ou uma altura em px.
  - Sem `recortes`, a captura grava a primeira dobra (900 px).
  - Para páginas longas, recorte só o que o vídeo mostra, em vez de versionar a página inteira.
- **`medir`:** `{nome: seletor}`. Para cada elemento visível dentro do recorte, o script imprime `nomeN: [x, y, largura, altura]`, em px CSS e já relativo ao topo do recorte, e grava tudo em `tmp/medidas-<config>.json`. São esses números que vão para `rings[].r`, `chips[].p` e o cursor.

## Caminho B: `snap.js` + `server.mjs` + `shoot.mjs` (páginas com login)

Use este caminho quando a página exige a sessão da pessoa. As credenciais nunca passam pelos scripts: a pessoa navega logada no próprio navegador.

1. Rode `node server.mjs`. Ele ouve em `127.0.0.1:9911` e grava em `captures/<pasta>/`.
2. A pessoa abre o sistema logada, cola o conteúdo de `snap.js` no console do navegador e, em cada tela e estado, executa:

   ```js
   await __snap('a0-ficha', { pasta: 'meu-video', trocas: [['NOME REAL', 'PESSOA DE EXEMPLO'], ['901234', '123456']] })
   ```

   O snapshot embute o CSS e as imagens, guarda o valor dos campos e remove os scripts.
3. Rode `node shoot.mjs meu-video` para gerar os PNGs em `shots/meu-video/`. Para recortar páginas longas, crie `shots/meu-video/recortes.json` no formato `{ "captura": { "saida": [y, altura] } }`. Um `y` negativo conta a partir do fim da página, e `{}` não gera imagem.
4. Rode `node measure.mjs meu-video [nomes...]` para listar as posições de links, botões, campos e títulos. Para outros elementos, defina `SELETOR='.card-pedido'`.

O snapshot não guarda:

- o arquivo escolhido num `input type=file`: troque o campo por um texto com o nome do arquivo antes de capturar;
- o conteúdo de iframes, que sai cinza: esconda-os.

Folhas de estilo de outra origem viram `@import`.

Se um estado não pode ser reproduzido no sistema, edite o HTML do snapshot em `captures/<pasta>/` (texto, classes, um alerta a mais) e rode o `shoot.mjs` de novo. Registre no README do vídeo quais telas foram montadas assim.

## Telas no roteiro

```js
{img:'shots/meu-video/p0-lista.png', H:900, url:'/pedidos', a:4.0, b:10.65, cam:[...]}
```

`H` é a altura do recorte, que a captura imprime. A tela pode ser mais alta que o viewport: a câmera rola por ela com keyframes de `cy`.
