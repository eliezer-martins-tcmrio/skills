# Formato dos arquivos

- [O `.diagrama.json`](#o-diagramajson)
- [Marcação nos textos](#marcação-nos-textos)
- [Relações](#relações)
- [O mínimo do `schema.json`](#o-mínimo-do-schemajson)

## O `.diagrama.json`

Os caminhos são relativos à pasta do próprio arquivo; caminhos absolutos também valem, mas prendem a configuração à sua máquina. Um campo com nome desconhecido é erro.

```jsonc
{
  "titulo": "Modelo de dados da biblioteca",
  "resumo": "São **{tabelas} tabelas** e **{relacoes} relações**. ...",  // os números são preenchidos pelo script
  "esquema": "../schema.json",
  "saida": "biblioteca.html",

  "areas": {                                   // na ordem em que recebem as cores padrão
    "acervo": { "nome": "Acervo", "descricao": "...", "cor": "#8a5a12" }   // cor é opcional
  },

  "tabelas": {                                 // "tabela", ou "esquema.tabela" se o nome se repetir
    "exemplar": {
      "nome": "Exemplares",                    // nome amigável, no plural
      "area": "acervo",
      "descricao": "...",                      // só se o schema.json não trouxer, ou para corrigi-la
      "descricoes": { "tombo": "..." },        // corrige ou completa a descrição de uma coluna
      "valores": { "1": "Disponível" },        // códigos e significados; também aceita [["1","..."]] ou ["..."]
      "dominio": true,                         // cartão claro, de tabela de apoio; com "valores" já vale true, e false desliga
      "externa": true,                         // de outro diagrama: borda tracejada, só as colunas usadas;
                                               // a relação entre duas externas não é desenhada
      "link": "outro.html#exemplar",           // página em que a tabela externa é detalhada
      "colunas": ["situacao"],                 // colunas a mais no cartão, além das chaves
      "coluna": 2, "y": 120                    // posição; o comando "posicionar" preenche
    }
  },

  "relacoesLogicas": [                         // ligações que o banco não conhece como FK
    { "tabela": "reserva", "colunas": ["leitor_id"], "pai": "leitor", "colunasPai": ["id"], "orfaos": 0 }
  ],
  "relacoes": { "livro>exemplar": "Um livro tem uma linha para cada cópia física." },
  "referencias": {                             // coluna que aponta para algo fora do diagrama
    "reserva.local_id": { "nome": "Locais", "texto": "local, no sistema de patrimônio" }
  },

  "roteiros": [
    { "nome": "Emprestar um livro", "passos": [
      { "titulo": "...", "tabelas": ["exemplar"], "relacoes": ["livro>exemplar"], "texto": "..." }
    ] }
  ],
  "tituloIdeias": "...",                       // opcional
  "ideias": [                                  // cada uma aceita um destes complementos
    { "titulo": "...", "texto": "...", "contagens": ["livro", "exemplar"] },
    { "titulo": "...", "texto": "...", "tabela": { "colunas": ["A", "B"], "linhas": [["1", "2"]] } },
    { "titulo": "...", "texto": "...", "codigo": ["SELECT *", "FROM livro"] }
  ],
  "tituloCuidados": "...",                     // opcional
  "cuidados": [ { "titulo": "...", "texto": "...", "tabela": "reserva" } ],

  "rodape": "...",                             // opcional; o padrão cita o arquivo e a data do esquema
  "maxColunas": 5,                             // largura máxima do arranjo automático
  "marcas": { "inferido": "INF", "remover": ["EF", "SQL"] },
  "estilo": {
    "cabecalho": "#092f57", "destaque": "#23708a",
    "fonte": { "familia": "Source Sans 3", "arquivo": "../fontes/source-sans-3.woff2" }
  }
}
```

- **`roteiros`**: as tabelas e relações de um passo continuam acesas nos seguintes. A primeira tabela da lista é a que aparece no painel.
- **`marcas`** serve para descrições do esquema que terminam com a origem entre colchetes, como `[EF]` ou `[INF]`. As de `remover` somem do texto. A de `inferido` vira "(inferido)", para o leitor saber que ninguém confirmou.
- **`fonte`** é embutida na página. Use uma que o projeto já tenha e cuja licença permita isso. Sem ela, a página usa a fonte do sistema.
- As cores ficam no formato `#rrggbb` e precisam dar contraste com texto branco; o script avisa quando não dão.

## Marcação nos textos

Só duas, em qualquer texto corrido: `` `código` `` e `**negrito**`. Nomes (de tabela, área, roteiro) e títulos de passo não as aceitam. O resto sai como foi escrito, inclusive HTML. No `codigo` das ideias, `**trecho**` destaca o trecho.

## Relações

A chave é `pai>filho`. Quando há mais de uma relação entre as mesmas tabelas, a chave leva as colunas do filho: `equipamento>movimento_item:trocado_id`, ou `a>b:col1+col2` em chave composta. O comando `iniciar` e as mensagens de erro mostram as chaves certas.

A cardinalidade é calculada:

| Ponta | Etiqueta | Quando |
|---|---|---|
| Pai | `1` | nenhuma coluna da relação aceita nulo |
| Pai | `0..1` | alguma coluna aceita nulo, ou `orfaos` é maior que zero |
| Filho | `N` | padrão |
| Filho | `0..1` | a chave primária, uma restrição única ou um índice único cabe nas colunas da relação |

A linha cheia é uma FK do banco. A tracejada é uma relação lógica, de `relacoesLogicas` ou de `logical_relationships` do esquema: use-a só com evidência, como o mapeamento do ORM, um `JOIN` de view ou uma rotina.

## O mínimo do `schema.json`

O formato completo é o da skill `database-documentation`. Para esta skill, basta:

```jsonc
{
  "meta": { "environment": "homologação", "generated": "15/01/2026" },   // opcional; vão para o painel e o rodapé
  "tables": [
    {
      "schema": "public", "name": "livro", "kind": "table",    // ou "view"
      "description": "Obra catalogada.",                       // ou "comment"
      "row_estimate": 210,                                     // opcional
      "domain": "acervo",                                      // opcional; agrupa a lista do comando "tabelas"
      "columns": [ { "name": "id", "type": "integer", "nullable": false, "description": "..." } ],
      "primary_key": { "columns": ["id"] },
      "foreign_keys": [ { "columns": ["autor_id"], "ref_schema": "public", "ref_table": "autor", "ref_columns": ["id"] } ],
      "unique_constraints": [ { "columns": ["isbn"] } ],
      "indexes": [ { "unique": true, "columns": ["isbn"], "where": null } ]
    }
  ],
  "logical_relationships": [                                   // opcional
    { "table": "reserva", "columns": ["leitor_id"], "ref_table": "leitor", "ref_columns": ["id"], "orphans": 0 }
  ]
}
```
