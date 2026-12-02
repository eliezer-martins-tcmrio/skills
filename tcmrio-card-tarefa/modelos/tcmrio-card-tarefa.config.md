# Parâmetros do tcmrio-card-tarefa

<!--
Modelo do arquivo de parâmetros da skill tcmrio-card-tarefa.

Onde colocar: na pasta das especificações das tarefas ou numa pasta acima dela,
dentro do repositório do projeto. A skill usa o arquivo mais próximo da
especificação, então um repositório pode ter um arquivo por conjunto de tarefas
(um por épico, por exemplo).

Este arquivo é opcional: sem ele, a skill deduz os valores, gera o card e grava
um arquivo destes com o que deduziu. Revise o gravado e complete as OBSERVAÇÕES.

Os caminhos são relativos à raiz do repositório. Apague estes comentários e os
exemplos que não servem ao seu projeto.
-->

- SAÍDA: docs/tarefas/cards
- CONTEXTO: docs/roadmap.md (total de tarefas, fase ou onda de cada uma, dependências e o que é feito em paralelo). docs/plano.md (só as seções citadas na especificação). docs/requisitos.md (o texto das regras citadas por código).
- CARD MODELO:
- OBSERVAÇÕES: Linha do topo "Nome do épico · Tarefa N de T · Sprint X". Use "cliente", nunca "usuário final". Não citar o processo de publicação. Telas para os mocks em src/Web/Views; cor da marca em src/Web/wwwroot/css/site.css.

<!--
O que vai em cada campo:

SAÍDA
    Pasta onde os cards são gravados. Vazio: uma pasta cards/ ao lado da especificação.

CONTEXTO
    Documentos que dão o quadro geral, cada um com o que tirar dele. A skill só
    usa o contexto para posição da tarefa, dependências, texto de regras e
    exemplos; regra nova nunca vem daqui.

CARD MODELO
    Um card já pronto, para copiar o estilo e a marcação. Vazio: o card de maior
    número da SAÍDA. Sem nenhum card, a skill usa o estilo base dela, e o primeiro
    card gerado vira o modelo dos próximos.

OBSERVAÇÕES
    Regras do projeto que a especificação não diz. Exemplos do que costuma entrar:
    - formato da linha do topo (épico, número da tarefa, sprint ou onda);
    - termos obrigatórios e proibidos do domínio;
    - o que não citar (processo de publicação, nomes de clientes);
    - nome ou formato de um fato do topo ("Dados no DEV" em vez de "Dados para
      testar"; "Tamanho" com Pequena, Média ou Grande);
    - padrão de nome da branch;
    - onde ficam as telas e o CSS do sistema, para os mocks e a cor da marca.
-->
