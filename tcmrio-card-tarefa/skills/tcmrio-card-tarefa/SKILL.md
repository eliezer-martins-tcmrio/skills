---
name: tcmrio-card-tarefa
description: Gera o card HTML de uma tarefa, uma página visual feita a partir da especificação .md dela, para anexar ao item do quadro (Planner, Jira, Azure Boards) e consultar na planning e no scrum poker. Use sempre que pedirem o card, a ficha, o resumo visual ou o guia rápido de uma tarefa ou de várias, ou para transformar especificações de tarefas em HTML para a planning, mesmo sem a palavra "card". Não escreve a especificação nem cria o item no quadro.
argument-hint: <caminho do .md da tarefa> [mais caminhos]
---

# Card da tarefa

Argumentos da chamada: $ARGUMENTS

Se a linha acima não traz um caminho (veio vazia, ou com o marcador sem substituição, como no Copilot), as especificações são as citadas no pedido.

O card é aberto na planning, na tela compartilhada, enquanto o time entende a tarefa e vota no scrum poker. Em 3 a 5 minutos, quem nunca viu a tarefa precisa saber: o que muda para o usuário, onde mexe no código, o que é difícil e o que fica de fora. Depois, quem implementa usa o card como mapa, e a especificação como fonte de verdade.

Por isso: figura antes de texto; cada título de seção já diz a conclusão; nada que não esteja na especificação.

## Arquivos desta skill

Ficam na mesma pasta deste `SKILL.md`:

- `estilo.css`: o estilo base (cores por variável, claro e escuro, componentes, mocks). Use quando o projeto ainda não tem card.
- `esqueleto.html`: a marcação de cada parte do card, com lugares a preencher. Leia antes de escrever o primeiro card de um projeto.

## Parâmetros

- **ESPECIFICAÇÃO**: o `.md` da tarefa, dos argumentos ou do pedido. Se o usuário disser só "a tarefa 5", procure o arquivo; havendo mais de um candidato, pergunte. Vários caminhos geram vários cards.
- Os demais vêm do arquivo `tcmrio-card-tarefa.config.md` mais próximo: o da pasta da especificação ou o de uma pasta acima dela, até a raiz do repositório. Vale também o nome antigo, `card-da-tarefa.config.md`. Formato:

  ```markdown
  # Parâmetros do tcmrio-card-tarefa

  - SAÍDA: <pasta dos cards>
  - CONTEXTO: <documentos do quadro geral (roadmap, plano, requisitos, glossário) e o que tirar de cada um>
  - CARD MODELO: <card para copiar o estilo; vazio = o card de maior número da SAÍDA>
  - OBSERVAÇÕES: <regras do projeto: termos obrigatórios ou proibidos, o que não citar, formato da linha do topo e dos fatos, onde estão as telas>
  ```

Sem esse arquivo, não pare para perguntar: deduza os valores, gere o card e só no fim confirme com o usuário. Deduza assim:
- SAÍDA: uma pasta `cards/` ao lado da especificação.
- CONTEXTO: os documentos que a especificação cita, inclusive os citados só por código (regras, decisões, outras tarefas).
- CARD MODELO: vazio.
- OBSERVAÇÕES: as regras de vocabulário e de escrita das instruções do projeto (`CLAUDE.md`, `AGENTS.md`, `.github/copilot-instructions.md`, glossário) e onde ficam as telas e o CSS do sistema.

Grave o arquivo com esses valores na pasta acima da das especificações (ao lado do roadmap ou do plano, se houver). Se já existe um `tcmrio-card-tarefa.config.md` (ou `card-da-tarefa.config.md`) em qualquer pasta entre a especificação e a raiz do repositório, use-o e não grave outro nem o sobrescreva. No fim, mostre o que gravou e pergunte se há OBSERVAÇÕES a acrescentar.

"Card de maior número" é o de maior número de tarefa no nome do arquivo; sem número no nome, o modificado por último. A data do arquivo no disco não serve: cópias e checkouts a igualam.

## Saída

- Na SAÍDA, um arquivo com o nome da especificação sem o prefixo de data e com `.html` (`2026-11-27-tarefa-05-ativar-nova-versao.md` → `tarefa-05-ativar-nova-versao.html`). Se já existir, leia antes de substituir. Se a pasta não existir, crie-a antes de escrever o card: a ferramenta de gravar arquivos do Copilot não cria pastas.
- Um só arquivo, sem JavaScript e sem nada externo (fontes, imagens, CSS, CDN). Ele precisa abrir em visualizadores de anexo (SharePoint, Confluence, Drive) e offline.
- `lang` no idioma da especificação e um `<title>` curto com o número e o assunto da tarefa.

## O que ler antes de escrever

1. A especificação, inteira. É a fonte de tudo o que o card afirma.
2. O CONTEXTO, só para o que ele dá: posição da tarefa no conjunto, dependências, o que anda junto, o texto das regras citadas, exemplos de negócio.
3. O estilo: o CARD MODELO, ou, sem ele, o `estilo.css` e o `esqueleto.html` desta skill (veja "Estilo"). Se a SAÍDA já tem cards, leia também um card de tarefa do mesmo tipo (tela, domínio, banco, rotina), para ver como ele resolveu a figura principal; o estilo já vem do modelo, e cada card a mais lido pesa em todo o resto da sessão. Se a tarefa anda junto com outra que já tem card, leia esse card no lugar dele, para manter os dois coerentes.
4. As instruções e o glossário do projeto, para usar os termos do domínio.
5. Se a tarefa muda uma tela, a tela atual no código (view, componente, template) e o CSS do sistema, para o mock reproduzir a tela real (cabeçalho, rótulos, botões) e marcar só o que muda.

O código serve para o mock e para conferir nomes. Um fato do código que a especificação não traz pode entrar como contexto ("hoje a lista mostra todas as versões"), nunca como regra ou requisito novo. Se o código contradiz a especificação, siga a especificação e aponte a divergência no relatório final.

## Estrutura

Monte o card nesta ordem, com as seções que a especificação alimenta: objetivo, escopo (inclui e não inclui), regras, o que construir, pontos de atenção, testes, verificação manual, critérios de aceite, dependências e referências, com o nome que tiverem. Parte do card sem fonte na especificação fica de fora, em vez de ser preenchida com suposições.

1. **Topo** (faixa colorida)
   - Linha de contexto: `<projeto ou épico> · Tarefa N de T · <onda, sprint ou fase>`, sem as partes que não se sabe, ou no formato das OBSERVAÇÕES.
   - Título: o da especificação.
   - Lead: o objetivo em 2 a 4 frases, em linguagem de negócio, com o resultado principal em negrito.
   - Fatos, nesta ordem, só os que existirem:
     - **Depende de**: tarefas, com o motivo quando não for óbvio.
     - **Destrava**: tarefas que dependem diretamente desta. Omita a dependência genérica de uma tarefa final que depende de todas.
     - **Anda junto com**: tarefas feitas em paralelo que mexem no mesmo assunto ou nos mesmos arquivos.
     - **Tamanho**: as frentes de trabalho numa linha ("um filtro em cinco consultas, duas guardas e o nome nos e-mails"). Ponha Pequena, Média ou Grande antes das frentes só se a especificação, o CONTEXTO ou as OBSERVAÇÕES classificarem; senão, a classificação vira um palpite que ancora o voto.
     - **Quem usa** (quem opera a tela, com o perfil, se a especificação disser) ou **Quem sente** (quem percebe o efeito sem operar nada, como numa rotina).
     - **Dados para testar**: o ambiente e a massa de dados da verificação.
     - **Branch**.
     - **Referências**: seções de documentos, regras, decisões.
2. **Navegação**: um link por seção, rótulos curtos (1 a 3 palavras).
3. **Figura principal**: a primeira seção, a imagem que explica a tarefa em 10 segundos. Escolha pelo tipo de tarefa:
   - muda tela: mock da tela nova, ou antes e depois, com o que entra marcado como novo e o que sai riscado;
   - muda fluxo, endpoint ou handler: diagrama SVG do caminho, com os ramos de erro e os passos novos destacados;
   - muda dados ou cálculo: um exemplo em números (antes → depois), em tabela ou SVG;
   - rotina, script, infraestrutura ou documentação: fluxo de passos com o passo novo em destaque e uma tabela "sem / com".

   Tarefa de mais de um tipo leva duas figuras lado a lado: a da mudança que o usuário vê e a do risco principal. O título diz a conclusão; o subtítulo diz como ler a figura ("Em coral, o que esta tarefa acrescenta.", com o nome da cor de destaque usada). Com mock, a seção termina com a nota de que mocks são apoio visual com dados fictícios.
4. **Resumo**: cinco cartões de 1 a 3 frases, nesta ordem:
   - **O que é**;
   - **Por que**;
   - **A regra** (a regra central numa frase) ou **O que não muda**, o que pesar mais;
   - **Ponto delicado**: o principal risco, dos pontos de atenção;
   - **Pronto quando**: os critérios de aceite numa frase.

   É o que o time lê antes de votar, então precisa se sustentar sozinho.
5. **Seções de regras**, de uma a três (quatro nas tarefas grandes): as regras que mais pesam no esforço ou no risco, cada uma com um visual (quadros "conta / não conta", tabela de casos, SVG de exemplo, passos numerados). O título afirma a regra ("Requisitos casam um a um, sem depender da ordem"). Escolha o que importa em vez de repetir a especificação. Trecho de código só se a especificação trouxer e ele for o centro da regra: curto, em `<pre><code>`.
6. **O que construir**: a ordem sugerida (se a especificação der) e se há script de banco ou migração. Um bloco por camada ou módulo, com o caminho no título e um item por arquivo ou método. Fecha com o quadro "Não pode escapar": os pontos de atenção que, esquecidos, quebram esta tarefa ou outra, incluindo conflitos com tarefas feitas em paralelo.
7. **Testes**: os cenários agrupados como a especificação agrupa (por arquivo, suíte ou camada), em frases curtas ("**Recusa:** …; **Aceita:** …"), sem copiar as tabelas inteiras. Tarefa sem testes automatizados troca esta seção por uma que faça sentido para ela (ex.: "Execução").
8. **Pronto**: a verificação manual em lista (ambiente, conta ou perfil, dados, ação e resultado) e, ao lado, "Fora desta tarefa" em tabela (o quê | onde será feito). Termina com o rodapé: a especificação como fonte e o aviso de que, em caso de dúvida, vale a especificação.

## Estilo

Do card modelo vêm o estilo e a marcação dos componentes; desta skill, a estrutura e as regras de conteúdo; as OBSERVAÇÕES valem acima das duas.

- Copie o `<style>` do modelo, ou o `estilo.css`, inteiro, sem mudar nenhuma regra existente: é o que mantém os cards de um projeto iguais entre si. Se faltar algo (um componente de mock, uma largura de figura), acrescente regras no fim, usando as variáveis existentes.
- Com `estilo.css`, troque as cores da marca pela cor principal do sistema, procurada no CSS ou no tema do projeto:
  - `--marca` (links, títulos de cartão): no claro, a marca; no escuro, a marca clareada até ficar legível sobre o fundo escuro;
  - `--faixa` (fundo da faixa do topo): no claro, a marca; no escuro, a marca escurecida; nos dois, com contraste AA para texto branco;
  - `--mock-marca`: a marca, sem variação, porque os mocks ficam sempre claros.

  Se a marca já for vermelha ou laranja, troque `--novo` por outra cor de destaque. Atualize o comentário do topo do `<style>` com essas decisões, para o próximo card.
- A cor de destaque (`--novo`, classes `nv`, `nvt`, `is-new`, `t-novo`) marca **só o que esta tarefa acrescenta ou muda**; usada para mais coisas, ela deixa de apontar a mudança. Verde: permitido ou mantido. Vermelho: recusado ou erro. Amarelo: atenção.
- Mocks (`.mock`) imitam telas do sistema e ficam sempre claros, como capturas de tela; o resto da página acompanha o tema claro ou escuro. Se o visual do sistema for outro (tabelas, botões, selos), ajuste os mocks com regras acrescentadas no fim.
- SVG dentro de `figure.fig > .sc`, com `viewBox` sem largura fixa, `role="img"` e um `aria-label` que descreve a figura. Texto e cores pelas classes (`b`, `mut`, `mono`, `nvt`, `okt`, `not`), nunca cor fixa, para funcionar nos dois temas. Confira as coordenadas: texto dentro das caixas e sem sobrepor setas.
- Largura do SVG: `w-big` (mínimo de 760 px) só para figura de largura total; em coluna de `.grid2`, use `w-mid` (mínimo de 440 px no celular). No celular, a letra encolhe na razão entre a largura mínima e a largura do `viewBox`, e o texto de 14 px não pode ficar abaixo de cerca de 11 px. Por isso, use `viewBox` de até cerca de 560 de largura com `w-mid` e de até cerca de 1000 com `w-big`. Fora disso, acrescente uma classe com a largura mínima certa.
- Tabela com mais de duas colunas leva `class="stack"` e `data-l` em cada `td`, para virar lista no celular.
- Nomes de código (classes, métodos, arquivos, erros, campos) em `<code>`, exatamente como na especificação.

## Regras de conteúdo

- Tudo o que o card afirma está na especificação ou no CONTEXTO. Não invente regra, campo, mensagem, arquivo ou teste: o time vai estimar e implementar a partir do card. Se o mock precisa de um texto que a especificação não dá, use dados fictícios e diga isso na legenda.
- Use os termos do domínio como estão na especificação e no glossário, sem sinônimos, e siga as OBSERVAÇÕES.
- Exemplos com os dados da especificação. Nenhum dado pessoal real (nome, documento, e-mail).
- Frases curtas, voz ativa, no idioma da especificação.
- Não cite etapas que a especificação não inclui (publicação, deploy, aprovação externa).
- Não dê estimativa em pontos ou horas: o card mostra o tamanho do trabalho (Tamanho, O que construir, Ponto delicado), e o voto é do time.
- Alvo de 25 a 50 KB, para 5 minutos de leitura. Se passar disso, corte texto, não figura.

## Antes de entregar

- Releia o card contra a especificação. Todo arquivo de "O que construir" e todo item de "Não inclui" aparecem. Todo critério de aceite está coberto em algum ponto do card (Pronto quando, regras, verificação). Nada contradiz o `.md`.
- Todo `href="#…"` da navegação aponta para um id que existe.
- Confira o visual: a página não rola na horizontal (só as figuras e os blocos de código, no contêiner deles), o texto dos SVG fica legível e nada se sobrepõe. Cada imagem examinada pesa em todo o resto da sessão, então confira só estes pontos:
  - no tema claro, em cerca de 1280 px e em 375 px: o topo e cada seção que tem SVG ou mock;
  - no tema escuro, só o topo em 375 px. As cores vêm todas de variáveis e os mocks ficam claros nos dois temas, então o topo basta para ver se o escuro está certo.

  Se corrigir algo, fotografe de novo só a parte corrigida.
  - Com uma ferramenta de navegador, abra o HTML nela.
  - Sem ela, use o Chrome ou o Edge em modo headless. No Windows, o `msedge.exe` fica em `C:\Program Files (x86)\Microsoft\Edge\Application`; no macOS, o Chrome em `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`; no Linux, `google-chrome` ou `chromium`. O modo headless não abre janela com menos de cerca de 500 px (corta a página em vez de mostrar o layout de celular) nem rola até o id pedido no endereço. Por isso, ponha o card num iframe, numa página temporária fora da SAÍDA:

    ```html
    <!DOCTYPE html><body style="margin:0"><iframe src="file:///<caminho do card>#<id da seção>" style="width:375px;height:1600px;border:0"></iframe>
    ```

    Fotografe essa página com uma janela um pouco mais larga que o iframe (600 px para o de 375, 1300 para o de 1280), acrescentando `--force-dark-mode` para o tema escuro:

    ```sh
    <navegador> --headless=new --hide-scrollbars --window-size=600,1600 --force-dark-mode --screenshot=<pasta temporária>/card-375-escuro.png file:///<página temporária>
    ```

    Faça uma imagem por ponto da lista acima (sem o id, o topo) e examine cada uma.
  - Sem navegador, ou se você não consegue ver imagens, diga que essa conferência não foi feita.
- Se conferiu o visual, mostre o screenshot do topo com a figura principal; se a ferramenta não exibe imagens, informe o caminho do PNG.
- No fim, informe:
  - o caminho do arquivo;
  - a figura principal escolhida e por quê;
  - os pontos da especificação que pareceram ambíguos ou contraditórios, inclusive divergências com o código;
  - se gravou o arquivo de parâmetros, o que gravou.

## Vários cards

Gere um por vez. Se o projeto ainda não tem card, faça o primeiro, mostre e só então siga com os outros: o estilo dele vale para todos.

Depois do primeiro, gere cada card num contexto limpo: um subagente por card, se a ferramenta tiver. Sem subagentes, gere o card seguinte e, no fim, sugira à pessoa abrir uma sessão nova para cada um dos que faltam. Na mesma sessão, a especificação, os cards lidos e os screenshots de um card continuam no contexto e são reenviados a cada passo dos seguintes, o que encarece e atrasa os próximos cards sem melhorá-los. Ao delegar, passe ao subagente o caminho da especificação, os parâmetros já resolvidos e o card modelo; no fim, junte os relatórios de cada card.
