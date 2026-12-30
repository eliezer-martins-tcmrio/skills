# Como descobrir e escrever os textos

O leitor é alguém competente que acabou de chegar ao projeto. Ele não conhece os nomes internos nem a história das tabelas.

## Onde procurar

Comece pelo que grava dados, porque é ali que estão as regras:

1. **Código que insere e atualiza** cada tabela: serviços, controllers, jobs. Anote o que mais muda na mesma operação.
2. **Triggers, rotinas e colunas calculadas**: fazem coisas que o código da aplicação não mostra.
3. **Views e consultas de relatório**: revelam os `JOIN`s que as pessoas de fato fazem e os filtros que não podem faltar.
4. **Mapeamento do ORM e enums**: relações sem FK, códigos com significado, diferenças de nome entre o banco e o código.
5. **Documentação existente**: dicionário de dados, lista de problemas, glossário, decisões.

Quando duas fontes discordam, vale a que executa. Se a diferença puder confundir alguém, ela é um cuidado. Se a descrição de uma coluna no esquema estiver errada, corrija-a em `descricoes`, para a página não se contradizer, e avise o usuário: a origem do erro continua no esquema.

## Só o que foi lido

Uma página bonita convence, inclusive quando está errada. Por isso:

- Cada frase precisa ter uma origem que você consiga apontar.
- Se for dedução, diga: "parece significar", "o código sugere". Se não der para saber, deixe de fora.
- "Hoje não há nenhum caso" vale para o banco e a data do esquema. Só escreva se tiver o dado.
- Não copie dados pessoais, senhas, nomes de servidor nem cadeias de conexão. A página circula.

## Cada texto

**Nome da tabela.** O termo que o usuário do sistema usa, no plural: "Itens da movimentação", e não "MovimentacaoItens". O nome físico já aparece embaixo.

**Áreas.** De duas a cinco, por assunto do negócio. Tabela de domínio fica na área de quem a usa. A descrição é uma frase curta.

**Resumo.** Duas ou três frases com a ideia central: qual tabela está no meio e o que gira em torno dela.

**Relação.** Uma frase curta sobre o negócio, que acrescente algo à cardinalidade já desenhada. "Quem está na fila. O banco não confere se o leitor existe" ensina; "leitor tem N reservas" repete o desenho.

**Roteiros.** De dois a quatro, um por processo real, com verbo no nome: "Atender uma requisição". De três a cinco passos, na ordem em que o sistema grava. O título do passo diz o que acontece; o texto diz o que muda nas colunas e por quê. Acenda em cada passo só as tabelas e relações de que o texto fala. Se um módulo só tem cadastro, sem processo, use os roteiros para as perguntas que as pessoas fazem aos dados, como "Verificar a cobertura", ou fique sem eles.

**Ideias.** Até três, sobre o que muda a forma de ler o modelo: uma distinção que todos confundem, um padrão que se repete, a consulta que resolve o caso mais comum. Teste mentalmente cada exemplo de SQL contra as colunas do esquema.

**Cuidados.** O que faria alguém errar uma consulta ou uma alteração: relação sem FK, dois caminhos entre as mesmas tabelas, código fixo que precisa mudar junto, trigger que sobrescreve valor, coluna com nome enganoso. O título já diz o problema; o texto diz a consequência ou o que fazer. De três a seis bastam. Não liste curiosidade.

## Estilo

Frases curtas, na voz ativa, sem adjetivo de propaganda. Nomes de tabela, coluna e valor entre crases. Explique a sigla na primeira vez ou não a use. Mantenha a língua do projeto; os rótulos fixos da página são em português.
