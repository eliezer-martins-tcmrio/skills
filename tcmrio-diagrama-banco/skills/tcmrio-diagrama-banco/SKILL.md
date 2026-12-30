---
name: tcmrio-diagrama-banco
description: Gera uma página HTML interativa e didática do modelo de dados de um banco, com tabelas agrupadas por área, relações com cardinalidade, roteiros guiados pelos processos, painel com todas as colunas e cuidados de uso. A estrutura vem de um schema.json e é conferida a cada geração. Use sempre que pedirem um diagrama ER moderno, visual, didático, interativo ou em HTML, para transformar um erDiagram do Mermaid, um .mmd ou o .svg dele em página, para explicar as tabelas de um módulo a quem chega ao projeto, ou para atualizar uma página feita com esta skill, mesmo sem a palavra "diagrama". Não documenta o banco inteiro nem lê o banco ao vivo (para isso há a database-documentation) e não serve para fluxogramas nem para arquitetura.
argument-hint: <diagrama .svg/.mmd, prefixo ou lista de tabelas> [mais diagramas]
---

# Diagrama de banco

Argumentos da chamada: $ARGUMENTS

Se a linha acima não traz nada (veio vazia, ou com o marcador sem substituição, como no Copilot), as tabelas são as citadas no pedido.

Quem abre a página quer entender um conjunto de tabelas que não conhece: o que cada uma guarda, como se ligam, o que acontece nelas quando o sistema funciona e onde é fácil errar. Um diagrama ER comum só responde à segunda pergunta.

O trabalho se divide assim:

- **O script cuida da estrutura.** Colunas, tipos, chaves, relações, cardinalidades, contagens, posição dos cartões e traçado das linhas saem do `schema.json`. Não os escreva à mão.
- **Você cuida do que explica.** Nomes amigáveis, áreas, a frase de cada relação, roteiros, ideias e cuidados. Isso não está no esquema: está no código, nas triggers, nas views, nas rotinas e na documentação do projeto.

## Arquivos desta skill

Ficam na mesma pasta deste `SKILL.md`:

- `scripts/gerar.mjs`: os comandos. Precisa só do Node 18 ou mais novo. Não instala nada nem acessa a rede.
- `scripts/arranjo.mjs`: posição dos cartões e traçado das linhas, usado pelo anterior.
- `assets/pagina.html`: o modelo da página. Não o copie nem o edite por projeto; o que muda fica na configuração.
- `references/formato.md`: os campos do `.diagrama.json` e o mínimo que o `schema.json` precisa ter. Leia antes de preencher a primeira configuração.
- `references/textos.md`: como descobrir e escrever os roteiros, as ideias e os cuidados. Leia antes de escrever os textos.

Nos comandos abaixo, `<skill>` é a pasta deste `SKILL.md`.

## Parâmetros

Vêm do arquivo `tcmrio-diagrama-banco.config.md` mais próximo: o da pasta do esquema ou o de uma pasta acima dela, até a raiz do repositório.

```markdown
# Parâmetros do tcmrio-diagrama-banco

- ESQUEMA: <caminho do schema.json>
- SAÍDA: <pasta das páginas>
- ESTILO: <fonte .woff2, cor do cabeçalho e cor de destaque do projeto>
- CONTEXTO: <onde estão as regras: código, rotinas, documentação do banco, glossário>
- OBSERVAÇÕES: <termos obrigatórios ou proibidos, o que não citar>
```

Sem esse arquivo, não pare para perguntar. Deduza, gere e diga no fim o que deduziu:

- ESQUEMA: procure `schema.json` em `docs/`. Se não houver, veja o passo 1.
- SAÍDA: a pasta do diagrama citado no pedido ou, sem ele, a do esquema.
- ESTILO: a fonte e as cores que o projeto já usa, se estiverem no repositório. Senão, o padrão da skill.
- CONTEXTO: o código que lê e grava essas tabelas.

## Passo a passo

### 1. Tenha o esquema

O `schema.json` é o que a skill `database-documentation` produz, para PostgreSQL, MySQL, SQL Server ou SQLite. Se ele não existir:

- com essa skill disponível e acesso ao banco, proponha gerá-lo por ela;
- senão, monte um com o mínimo descrito em `references/formato.md`, a partir do DDL, das migrations ou do mapeamento do ORM. Diga no rodapé da página de onde ele veio. Um `.mmd` sozinho não basta: ele não diz quais colunas formam cada relação.

Não acrescente ao esquema nada que não esteja na fonte.

### 2. Escolha as tabelas

```
node <skill>/scripts/gerar.mjs tabelas <schema.json>
```

Se o pedido cita um `.svg` ou `.mmd`, use as mesmas tabelas dele. O `.svg` costuma ter um `.mmd` de mesmo nome ao lado, mais fácil de ler.

De 6 a 18 tabelas é o que se entende de uma vez. Acima de 25, proponha dividir por módulo e use `externa` para as tabelas que ligam um diagrama ao outro.

### 3. Crie a configuração

```
node <skill>/scripts/gerar.mjs iniciar <schema.json> <pasta>/<nome>.diagrama.json <tabela ou padrão*> [...]
```

O comando lista as relações que o esquema conhece e avisa o que aponta para fora. Ele deixa `PREENCHER` em cada texto que falta.

Guarde o `.diagrama.json` ao lado do HTML e versione os dois: a página é gerada de novo a partir dele.

### 4. Leia as fontes e preencha

Siga `references/textos.md`. Em resumo: ache no código cada operação que grava nessas tabelas, transforme as principais em roteiros e guarde o que surpreender como cuidado. Só afirme o que você leu.

### 5. Gere

```
node <skill>/scripts/gerar.mjs gerar <nome>.diagrama.json
```

O script recusa a página se faltar texto, se uma relação ou coluna citada não existir ou se um campo estiver com o nome errado, e mostra as chaves válidas. Para ver o desenho antes de escrever os textos, use `--rascunho`; não entregue uma página gerada assim.

O arranjo é automático e leva alguns segundos. Quando estiver bom, grave as posições: o desenho deixa de mudar entre uma geração e outra, e gerar fica instantâneo.

```
node <skill>/scripts/gerar.mjs posicionar <nome>.diagrama.json
```

Para refazer do zero, acrescente `--refazer`. Para mudar um cartão, altere `coluna` e `y` dele na configuração e gere de novo. Trate cada `aviso:` que aparecer: ele aponta linha sobre cartão, áreas que se invadem ou cor clara demais.

### 6. Confira

Abra a página no navegador da ferramenta. Se ele não abrir arquivos locais, sirva a pasta em `127.0.0.1` e encerre o servidor no fim. Sem navegador, tire screenshots com o Chrome ou o Edge em modo headless. Veja:

- em 1680 px, 1000 px e 390 px de largura: a página não rola para o lado (só o diagrama rola), e nada fica cortado;
- cada roteiro do começo ao fim: a tabela citada no texto está acesa, e a linha certa também;
- duas ou três tabelas clicadas: descrição, relações e valores fazem sentido juntos;
- o console, sem erros.

Depois releia cada frase e pergunte de onde ela veio. Corrija ou apague as que não têm resposta. O script garante a estrutura, mas não garante os textos.

### 7. Entregue

Se um README ou índice já lista os diagramas, inclua o link ao lado dos existentes. Diga ao usuário:

- o arquivo gerado, com o número de tabelas e relações;
- o que você conferiu, e em que larguras;
- as frases que dependem de interpretação e merecem a revisão de quem conhece o negócio;
- os problemas do banco ou do código encontrados na leitura. Não os corrija sem pedido.

Lembre que GitHub e GitLab mostram o código do HTML: é preciso baixar a página ou abri-la localmente.

## Atualizar uma página

Quando o esquema mudar, rode só o `gerar`. Se uma tabela ou relação usada nos textos sumiu, ou se surgiu uma relação nova entre as tabelas do diagrama, ele para e diz qual. Uma tabela nova só entra se você a acrescentar em `tabelas`. Se um cartão ganhou linhas e passou a encostar em outro, rode `posicionar --refazer`.
