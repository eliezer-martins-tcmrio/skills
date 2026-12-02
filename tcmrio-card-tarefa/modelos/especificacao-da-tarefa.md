# Tarefa N: <título curto, no infinitivo ou como resultado>

<!--
Modelo de especificação de tarefa. A skill tcmrio-card-tarefa funciona com qualquer
especificação em Markdown, mas o card sai mais completo quando as seções abaixo
existem: cada uma alimenta uma parte do card (indicada em cada comentário).

Seção que não se aplica pode sair. Seção que falta deixa a parte correspondente
fora do card: a skill não inventa conteúdo.

Nome do arquivo sugerido: AAAA-MM-DD-tarefa-NN-assunto-em-minusculas.md
O card sai com o mesmo nome, sem a data: tarefa-NN-assunto-em-minusculas.html
-->

- **Roteiro**: `docs/roadmap.md`
- **Plano**: `docs/plano.md` (seções X a Y)
- **Regras**: RN-01 a RN-03. Decisões DV-01 e DV-02
- **Depende de**: tarefa M
- **Dados da verificação**: <ambiente e massa de dados para testar>

<!-- Card: os fatos do topo (Depende de, Dados para testar, Referências). -->

## Objetivo

<!-- Card: o lead do topo e o cartão "O que é". Escreva em linguagem de negócio. -->

<O que muda para o usuário, em 2 a 4 frases. Termine com o resultado principal.>

<Um exemplo concreto, com dados: "No exemplo do roteiro, ...".>

## Escopo

<!-- Card: "O que construir" e a tabela "Fora desta tarefa". -->

**Inclui:**

- <item>
- <item>

**Não inclui:**

| Fora desta tarefa | Onde será feito |
|---|---|
| <item> | Tarefa X |

## Regras de negócio

<!-- Card: o cartão "A regra" e as seções de regras, cada uma com um visual.
     Regras com casos (aceita/recusa, conta/não conta, antes/depois) viram tabelas. -->

- **<Nome da regra>** (RN-01): <a regra>.
- **<Nome da regra>**: <a regra>. Exemplo: <caso>.

## Permissões

<Quem pode fazer o quê; ou "Não mudam".>

## O que construir

<!-- Card: "O que construir", um bloco por camada com um item por arquivo.
     Diga a ordem sugerida, se houver, e se há script de banco ou migração. -->

Sugestão de ordem: <ordem>.

### <Camada> (`<caminho>`)

| Arquivo | Conteúdo |
|---|---|
| `<caminho/Arquivo>` | <o que muda; "Arquivo novo" quando for o caso> |

<Detalhes por arquivo ou método, com trechos de código só quando ajudarem.>

## Pontos de atenção

<!-- Card: o cartão "Ponto delicado" e o quadro "Não pode escapar".
     Ponha primeiro o que, esquecido, quebra esta tarefa ou outra. -->

1. **<Risco>.** <Por que importa e como evitar.>
2. **Conflito com a tarefa X.** <Arquivos que as duas tarefas alteram.>

## Testes

<!-- Card: a seção "Testes", com os cenários agrupados como aqui. -->

| Arquivo | Conteúdo |
|---|---|
| `<caminho/ArquivoTests>` | <o que cobre> |

| Cenário | Resultado esperado |
|---|---|
| <cenário> | <resultado> |

## Verificação manual

<!-- Card: "Conferir" na seção "Pronto". -->

**Ambiente necessário:** <ambiente, conta ou perfil, dados.>

| Ação | Esperado |
|---|---|
| <ação> | <resultado> |

## Critérios de aceite

<!-- Card: o cartão "Pronto quando" e a seção "Pronto". -->

- [ ] <critério verificável>
- [ ] <critério verificável>

## Entrega

- Branch `<nome-da-branch>`, derivada de `<branch base>`.

## Referências

| O quê | Onde |
|---|---|
| <assunto> | `<caminho>` |
