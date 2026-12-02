# Referência do roteiro (`startVideo`)

Leia antes de escrever ou alterar uma página de vídeo. Os exemplos completos estão em `assets/exemplo/exemplo.html` (só trilha, com pausas de leitura e cena própria) e `assets/exemplo/exemplo-narrado.html` (narrado).

## Sumário

1. Estrutura de uma página
2. Palco, telas e coordenadas
3. Opções de `startVideo`
4. Passos, telas e anotações
5. Sucesso, véus, saída de cena e cenas próprias
6. Pausas de leitura (`holds`)
7. Som (`sfx`)
8. Narração no roteiro
9. Helpers globais
10. Avisos do motor
11. Ritmo: números de referência

## 1. Estrutura de uma página

```html
<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Nome do vídeo</title>
<link rel="stylesheet" href="motion.css">
<style>/* estilos das cenas próprias, se houver */</style>
</head>
<body>
<!-- só nos narrados, nesta ordem: -->
<script src="meu-video-falas.js"></script>
<script src="meu-video-voz.js"></script>
<script src="engine.js"></script>
<script>
  const STEPS=[...], SCREENS=[...], RINGS=[...], CHIPS=[...], CURSOR=[...], CLICKS=[...];
  startVideo({ intro:{...}, outro:{...}, steps:STEPS, screens:SCREENS, ... });
</script>
</body>
</html>
```

O nome do arquivo é o nome do vídeo: `node build.mjs meu-video` renderiza `meu-video.html`. O vídeo é narrado quando existe `meu-video-falas.js`.

Para ver a animação, abra a página no navegador: ela toca em loop. Com `?t=12` no endereço, fica parada no segundo 12 do vídeo final.

## 2. Palco, telas e coordenadas

- **Palco:** 1920×1080.
  - O painel de passos fica à esquerda (x = 110, largura 480, topo em 240).
  - O navegador ocupa 1160×769 em (670, 118). A barra de endereço tem 44 px, e a área da página (viewport) tem 1160×725.
  - A barra de progresso fica em y = 935, sob o navegador.
  - As cenas próprias usam 1160×790 em (670, 110). A classe `.cena` do `motion.css` já faz isso.
- **Telas:** PNGs capturados com 1440 px CSS de largura em escala 2× (2880 px de largura real). `H` é a altura da tela em px CSS, ou seja, a altura do PNG dividida por 2. A captura imprime esse valor.
- **Coordenadas:** destaques, etiquetas e cursor usam px CSS da página (largura 1440). O motor converte para o palco pela câmera do momento. Use as medidas que `capturar.mjs` ou `measure.mjs` imprimem e não chute posições.
- **Câmera:** keyframes `[tempo, [cx, cy, zoom], ease]`.
  - `cx` e `cy` são o ponto da página que fica no centro do viewport.
  - Com zoom 1, a largura inteira da página aparece (escala 1160/1440 ≈ 0,806). Com zoom `z`, aparecem cerca de `1440/z × 900/z` px da página.
  - O motor limita o centro às bordas da imagem. Por isso, com zoom 1,6, `cx` fica entre 450 e 990, e não adianta pedir 1300.
  - O ease de cada keyframe vale para o trecho que chega nele (`io` é o padrão; `out` freia na chegada).
  - Sem `cam`, a tela fica parada em `[720, 450, 1]`.

## 3. Opções de `startVideo`

| Opção | Formato | Efeito |
| --- | --- | --- |
| `intro` | `{kicker, lines, sub}` | Abertura, de 0 a 4 s. `lines` é `[['Como','aderir'],['*trajetória']]` ou a string `'Como aderir\|*trajetória'` (`\|` quebra a linha; `*` marca a palavra na cor de acento). |
| `outro` | `{at, kicker, lines, sub, size, pills}` | Encerramento a partir de `at`. `size` é o tamanho do título (padrão 106). `pills: false` tira as pílulas dos passos. |
| `duration` | segundos | Fim do vídeo, no tempo do roteiro. Padrão: `outro.at + 4`, na grade. |
| `steps` | array | Painel de passos e barra de progresso. Ver seção 4. |
| `screens` | array | Telas do navegador. Ver seção 4. |
| `rings`, `chips`, `cursor`, `clicks` | arrays | Anotações. Ver seção 4. |
| `veils` | `[[a, pico, b]]` | Clarão branco sobre o navegador, para marcar a troca de tela. |
| `success` | `{a, out:[a, b], h, p}` | Selo de sucesso sobre o navegador. |
| `away` | `[[a, b]]` | O navegador sai de cena entre `a` e `b` (para uma cena própria). |
| `stageHTML` | string | HTML extra no palco, como as cenas próprias. |
| `scenes` | `[f(t, v)]` | Funções chamadas a cada quadro, com o tempo do roteiro `t` e o do vídeo `v`. |
| `holds` | `[[a, b, extra]]` | Pausas de leitura. Ver seção 6. |
| `narracao` | objeto de `narracao()` | Liga a narração. Ver seção 8. |
| `marca` | `{logos:{abertura:[esq, dir], encerramento:[esq, dir], assinatura:[img, img]}, host}` | Logos em versão negativa (para fundo escuro). Na abertura e no encerramento, ficam nos cantos. A `assinatura` aparece no canto inferior esquerdo durante os passos, com um fio entre as imagens. `host` é o texto cinza da barra de endereço (padrão `app`). Todos são opcionais: sem `logos`, valem os do TCMRio (`MARCA_PADRAO` no `engine.js`), e cada chave passada substitui só a sua. Para pôr o logo da unidade à direita: `abertura:['brand/logo_tcmrio_horizontal_negativo_gradiente.png','brand/logo_unidade_negativo.svg']` e `assinatura:['brand/logo_tcmrio_sigla_negativo.png','brand/logo_unidade_negativo.svg']`. |
| `textos` | `{passo:(i, n)=>…}` | Rótulo do passo (padrão `Passo i de n`). |
| `sfx` | objeto | Som. Tudo tem padrão. Ver seção 7. |

## 4. Passos, telas e anotações

**Passos (`steps`):**

```js
{n:'01', t:'Abra a lista', d:`Em ${B}Chamados${_B}, veja ...`, a:4.0, b:10.5, lab:'Lista'}
```

- `n` é o número grande (padrão: a posição, com dois dígitos).
- `t` é o título. Use até 4 palavras, porque cabem duas linhas de 56 px.
- `d` é a frase, com até uns 140 caracteres. `B` e `_B` destacam palavras em branco.
- `a` e `b` são o início e o fim do passo.
- `lab` é o rótulo curto da barra de progresso e das pílulas do encerramento.

O primeiro passo começa em 4,0, quando o navegador termina de entrar. O último vai até o encerramento.

**Telas (`screens`):**

| Campo | Efeito |
| --- | --- |
| `img`, `H` | Imagem e altura em px CSS. |
| `url` | Caminho digitado na barra de endereço quando a tela entra. |
| `a`, `b` | Janela da tela. Sobreponha uns 0,15 a 0,3 s com a tela vizinha para a troca não piscar. |
| `cam` | Keyframes da câmera (seção 2). |
| `swap` | `[[t, img]]`: troca a imagem no instante `t`, sem trocar de tela (o estado da página mudou depois de um clique ou de um preenchimento). |
| `keepUrl` | Não redigita o endereço. |
| `fxIn`, `fxOut` | `'scroll'` faz a entrada ou a saída como uma rolagem rápida com blur. |

**Destaque (`rings`):** `{s, r:[x, y, w, h], a, b, rad}`.

- `s` é o índice da tela.
- `r` é o retângulo, normalmente a medida do elemento.
- `rad` é o raio da borda, com padrão 14. Use 10 a 12 em botões.

**Etiqueta (`chips`):** `{s, p:[x, y], o:[dx, dy], txt, ic, a, b}`.

- `p` é a âncora na página: um ponto na borda do elemento, não no meio do texto.
- `o` é o deslocamento da etiqueta em px do palco, a partir da âncora. Ela começa em `x + dx` e fica centrada verticalmente em `y + dy`.
- `ic` é um caractere de ícone, como `✓`, `!`, `i`, `→`, `↑`, `★`, `✎`, `≡`, `⏱` ou `+`.
- Use até uns 35 caracteres.

A etiqueta nunca sai do navegador: o motor a encosta na borda. Mesmo assim, escolha `o` para que ela não cubra o que aponta.

**Cursor (`cursor`):** `{s, a, b, keys:[[t, [x, y], ease]]}`.

- O trajeto é em coordenadas da página.
- Comece longe do alvo (por exemplo, `[900, 600]`), chegue ao alvo uns 0,2 a 0,3 s antes do clique e fique parado até `b`.

**Clique (`clicks`):** `{t, s}`.

- Precisa de uma trilha de cursor na mesma tela que contenha `t`.
- O cursor aperta, solta duas ondas e toca o som de clique.
- A troca de tela vem uns 0,5 a 1 s depois do clique.

## 5. Sucesso, véus, saída de cena e cenas próprias

- **`success`:** `{a, out:[a2, b2], h, p}`.
  - Entra em `a`: o check se desenha, depois vêm os anéis e os confetes.
  - Some entre `a2` e `b2`. Deixe pelo menos 1,3 s entre `a` e `a2`.
  - Toca o sino em `a + 0,5`. A tela seguinte pode começar em `a2`, por baixo do selo.
- **`veils`:** `[[a, pico, b]]`. Use um véu curto (cerca de 0,7 s) centrado na troca de tela.
- **`away`:** o navegador sai em 0,6 s a partir de `a` e volta nos 0,7 s antes de `b`. Para não voltar antes do encerramento, use um `b` depois do fim do vídeo.
- **Cenas próprias:** servem para o que não tem tela, como uma regra, uma comparação, uma linha do tempo ou um cálculo. O padrão é:

```js
const EVH=`<div class="cena" id="ev">
  <div class="ck" id="ev-k" style="position:absolute;top:40px">Rótulo</div>
  <div class="ct" id="ev-t" style="position:absolute;top:72px">Título com <b>destaque</b></div>
  <div class="card" id="ev-c0" style="left:0;top:200px;width:560px;height:250px"><i>1</i><div><h4>Título</h4><p>Texto.</p></div><span class="hl" id="ev-h0"></span></div>
</div>`;
const CENA=[25.2, 31.6]; // janela no tempo do roteiro
function cena(t){
  const [a,b]=CENA, vis=t>=a&&t<=b; $('ev').style.display=vis?'block':'none'; if(!vis) return;
  css($('ev'),{opacity:prog(t,a,a+.3)*(1-prog(t,b-.4,b,'in'))});
  css($('ev-k'),{opacity:prog(t,a+.1,a+.5),transform:`translateY(${22*(1-prog(t,a+.1,a+.65,'out'))}px)`});
  const p=prog(t,25.5,25.95,'back');
  css($('ev-c0'),{opacity:Math.min(1,prog(t,25.5,25.8)*1.4),transform:`scale(${.88+.12*p})`});   // entrada do cartão
  css($('ev-h0'),{opacity:prog(t,27,27.3)*(1-prog(t,28.4,28.7))});                               // contorno aceso
}
startVideo({ ..., away:[[25, 40]], stageHTML:EVH, scenes:[cena] });
```

Desenhe tudo em função de `t`, com `prog`, `kf` e os easings: nada de CSS transitions nem de relógio. Ícones de traço podem ser SVG inline com `stroke="#fff"`. Para linhas do tempo, desenhe `div`s posicionadas e anime `scaleX`. Os pops de entrada dos cartões vão em `sfx.pops`, junto com os das etiquetas.

## 6. Pausas de leitura (`holds`)

Escreva o roteiro sem pausas e acrescente `holds: [[a, b, extra]]`. O trecho `a..b` do roteiro passa a durar `extra` segundos a mais no vídeo. A animação desacelera e volta ao ritmo num cosseno elevado, sem tranco.

Tudo o que vem depois é empurrado, inclusive os sons e a trilha. O fundo, o balanço do navegador, a pulsação dos destaques e os confetes seguem o relógio do vídeo, então a tela não congela.

- Ponha a pausa quando a etiqueta ou o cartão já entrou e ainda não começou a sair (de `a + 0,45` a `b − 0,25` da etiqueta), de preferência com a câmera parada.
- Use `extra` múltiplo de 0,5 e não deixe som dentro de `a..b`, para a música continuar na batida. O motor avisa quando isso acontece.
- Use também uma pausa na abertura (`[1.9, 3.1, 1.0]`) e outra no encerramento (por volta de `outro.at + 2`, com 0,5).
- `render.mjs stills` recebe tempos do vídeo final, já com as pausas. A duração final é `duration` mais a soma dos `extra`.
- Nos vídeos narrados, não use `holds`: a pausa estica a imagem, mas não a voz. O tempo de leitura vem das falas.

## 7. Som (`sfx`)

Todo evento de som deve cair num múltiplo de 0,5 s (uma batida a 120 BPM). O motor preenche os padrões a partir da própria timeline. Por isso, quando um clique ou uma etiqueta muda de lugar, o som acompanha.

| Campo | Padrão | Som |
| --- | --- | --- |
| `clicks` | `clicks[].t` | Clique. |
| `hovers` | `[]` | Clique a 35%, para passar o mouse. |
| `pops` | `chips[].a` | Pop na entrada de uma etiqueta ou de um cartão. Ao sobrescrever, inclua os das etiquetas: `[...CHIPS.map(c=>c.a), ...]`. |
| `whooshes` | inícios dos passos e das telas, e meia batida antes do encerramento | Whoosh de troca de cena. |
| `softWhooshes` | `[]` | Os tempos de `whooshes` listados aqui tocam a 55% (movimentos de câmera). |
| `chime` | `success.a + 0,5` | Sino de sucesso (número ou lista). |
| `hit` | `outro.at` na grade seguinte | Batida final: a bateria para e entra o acorde final. |
| `music` | ver abaixo | Forma da trilha. |

`sfx.music`:

| Parâmetro | Padrão | Efeito |
| --- | --- | --- |
| `duration` | `duration` do roteiro | Duração da trilha. |
| `breaths` | meia batida antes do `success` | `[[a, b]]`: o bumbo e o baixo param, para preparar um momento de destaque. |
| `hatsFrom` | 6 (`null` se narrado) | Entrada do chimbal. |
| `doubleHatsFrom` | início do passo do meio (`null` se narrado) | Chimbal dobrado, para o crescendo. |
| `clapsFrom` | 8 (`null` se narrado) | Palmas nos tempos 2 e 4. |
| `kick` | 1 (0,55 se narrado) | Ganho do bumbo. |
| `crashes` | 4 s e passos alternados | `[[t, ganho]]`: pratos. |
| `risers` | 2–4 s, 2 s antes do `hit` e antes do sucesso | `[[a, b, ganho]]`: subidas de ruído. |

A bateria entra em 4 s, no fim da abertura, e a harmonia (Am–F–C–G, um acorde a cada 2 s) se alinha a ela.

## 8. Narração no roteiro

```js
const N=narracao(), {FT}=N;          // lê window.FALAS e window.VOZ
N.fala('abertura', .5);              // agenda na batida seguinte, ≥ 0,3 s depois da anterior, nunca antes de min
const S1=4.0;
N.fala('lista', S1+1.0); N.fala('novo');
const CLK=up(N.fim('novo'));         // fim exato da fala, levado para a batida seguinte
N.em('lista','situação')             // instante em que a palavra é dita (proporção de caracteres), na batida mais próxima
N.agora()                            // fim da última fala agendada
startVideo({ ..., narracao:N });     // exporta os tempos das falas para a mixagem
```

- Agende todas as falas de `FALAS`, na ordem. O motor avisa quando alguma fica sem horário.
- Passos, telas, destaques, etiquetas e cliques se apoiam em `FT[id]`, `N.fim(id)` e `N.em(id, palavra)`. Não use números fixos, que se desencontram quando um texto muda.
- Deixe uns 2 s entre o fim da última fala e `duration`.
- Para uma pausa no meio de uma frase, divida-a em falas e passe o `min` da seguinte: `N.fala('item2', N.agora()+.8)`.

## 9. Helpers globais

O `engine.js` deixa estes nomes no escopo global para o roteiro e as cenas: `clamp`, `lerp`, `E` (easings `lin`, `out`, `in`, `io`, `expo`, `back` e `quint`), `prog(t, a, b, ease)`, `kf(t, keys)`, `$(id)`, `css(el, estilos)`, `rnd(semente)`, `up(x)` e `near(x)` (grade de 0,5 s), `B` e `_B` (negrito branco) e `narracao()`.

## 10. Avisos do motor

O `render.mjs` imprime `window.AVISOS` em todos os modos. O motor avisa sobre:

- tela sem `H`;
- anotação que aponta para uma tela que não existe;
- clique sem trilha de cursor;
- som ou início de fala fora da grade de 0,5 s;
- `extra` que não é múltiplo de 0,5;
- som dentro de uma pausa de leitura;
- `hit` perto demais do fim;
- fala sem horário ou terminando depois do fim;
- `holds` num vídeo narrado.

Trate cada aviso antes de gerar o vídeo.

## 11. Ritmo: números de referência

| Momento | Duração |
| --- | --- |
| Abertura | 0 a 4 s, fixa (o navegador entra entre 3,5 e 4,7 s). |
| Passo | 5 a 9 s sem as pausas. |
| Movimento de câmera | 0,8 a 1,5 s, com `io`. |
| Etiqueta | Pelo menos 1,3 s na tela, mais a pausa de leitura (1 s). |
| Cursor | Cerca de 1 s de trajeto antes do clique. |
| Troca de tela | 0,5 a 1 s depois do clique. |
| Selo de sucesso | 1,3 a 1,8 s. |
| Encerramento | Cerca de 4 s, mais a pausa. |
| Vídeo só com trilha | Entre 40 s e 2,5 min. Acima disso, divida em vídeos por assunto. |
