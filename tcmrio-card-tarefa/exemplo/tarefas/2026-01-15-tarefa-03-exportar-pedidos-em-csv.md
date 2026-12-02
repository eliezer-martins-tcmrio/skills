# Tarefa 3: Exportar pedidos em CSV

<!-- Especificação fictícia, de um backoffice de loja inventado, para demonstrar a skill tcmrio-card-tarefa. -->

- **Épico**: Relatórios do backoffice, tarefa 3 de 8, sprint 12
- **Regras**: RN-11 a RN-14
- **Depende de**: tarefa 1 (filtros da lista de pedidos)
- **Anda junto com**: tarefa 4 (exportar clientes), que usa o mesmo gerador de CSV
- **Dados da verificação**: homologação, com a massa "pedidos-2025"

## Objetivo

Na tela Pedidos, o atendente exporta para CSV os pedidos que o filtro mostra, para conferir os envios com a transportadora numa planilha. Hoje ele copia a tabela página por página. A exportação respeita o filtro, vai até 10.000 pedidos e fica registrada na auditoria.

No exemplo do roteiro, o atendente filtra os pedidos "Enviados" de 01/12/2025 a 31/12/2025 (2.340 pedidos) e recebe o arquivo `pedidos-2025-12-01-a-2025-12-31.csv`.

## Escopo

**Inclui:**

- Botão "Exportar CSV" na tela Pedidos, ao lado de "Filtrar".
- `ExportarPedidosCsv` (consulta e comando) na camada de aplicação.
- `GeradorCsv`, que a tarefa 4 também vai usar.
- Registro da exportação na auditoria.
- Permissão `Pedidos.Exportar`.

**Não inclui:**

| Fora desta tarefa | Onde será feito |
|---|---|
| Exportação em Excel (.xlsx) | Tarefa 6 |
| Exportação agendada por e-mail | Tarefa 8 |
| Exportação de clientes | Tarefa 4 |

## Regras de negócio

- **Mesmo filtro** (RN-11): o CSV traz exatamente os pedidos que o filtro da tela traz, de todas as páginas, na mesma ordem.
- **Limite** (RN-12): até 10.000 pedidos. Acima disso, a exportação é recusada com `ExportacaoAcimaDoLimite(total)`, e a tela pede para refinar o filtro. Filtro sem pedidos também é recusado, com `ExportacaoSemPedidos`.
- **Colunas e formato** (RN-13): Número, Data, Cliente, Status, Valor total, Transportadora e Código de rastreio. Separador ponto e vírgula; UTF-8 com BOM, para o Excel abrir os acentos certos; datas em dd/MM/aaaa; valores com vírgula decimal, duas casas e sem separador de milhar. Campo com ponto e vírgula ou aspas vai entre aspas.
- **Dados pessoais** (RN-14): o CPF do cliente não sai no CSV; o nome sai.
- **Nome do arquivo**: `pedidos-{início}-a-{fim}.csv`, com as datas do filtro em aaaa-MM-dd. Sem período no filtro, `pedidos-{data de hoje}.csv`.
- **Auditoria**: cada exportação grava o usuário, o filtro aplicado e a quantidade de pedidos.

## Permissões

Nova permissão `Pedidos.Exportar`, dada aos perfis Atendente e Supervisor. Sem ela, o botão não aparece e a ação responde 403.

## O que construir

Sugestão de ordem: `GeradorCsv` com os testes, consulta, comando, tela e script de banco.

### Domínio (`src/Loja.Dominio`)

| Arquivo | Conteúdo |
|---|---|
| `Pedidos/FiltroPedidos.cs` | `ParaDescricao()`: o texto do filtro, para a auditoria |
| `Exportacao/GeradorCsv.cs` | Arquivo novo: gera o CSV a partir de colunas e linhas, com o formato da RN-13 |

### Aplicação (`src/Loja.Aplicacao`)

| Arquivo | Conteúdo |
|---|---|
| `Pedidos/ExportarPedidosCsv.cs` | Arquivo novo: `Query` (conta os pedidos e recusa fora do limite) e `Command` (carrega, gera o arquivo e grava a auditoria) |
| `Auditoria/TipoEventoAuditoria.cs` | Novo valor `ExportacaoPedidos` |

### Web (`src/Loja.Web`)

| Arquivo | Conteúdo |
|---|---|
| `Views/Pedidos/Index.cshtml` | Botão "Exportar CSV", só com a permissão, levando o filtro atual |
| `Controllers/PedidosController.cs` | Ação `ExportarCsv` (GET), que devolve o arquivo ou o aviso do limite |

### Banco

| Arquivo | Conteúdo |
|---|---|
| `scripts/2026-01-15-permissao-pedidos-exportar.sql` | Permissão `Pedidos.Exportar` e o vínculo aos perfis Atendente e Supervisor |

## Pontos de atenção

1. **A consulta é a do filtro.** Reaproveite `FiltroPedidos`, da tarefa 1. Uma segunda consulta, só para o CSV, acaba divergindo da tela.
2. **Contar antes de carregar.** O limite é conferido com uma contagem antes de carregar os pedidos. Carregar 50 mil pedidos para recusar depois esgota a memória do servidor.
3. **Formato para o Excel.** Sem BOM, os acentos quebram; com vírgula como separador, o valor decimal parte as colunas.
4. **Conflito com a tarefa 4.** As duas usam `GeradorCsv`: esta cria, a 4 só consome. Combine a assinatura antes de a 4 começar.

## Testes

| Arquivo | Conteúdo |
|---|---|
| `tests/Loja.Dominio.Testes/Exportacao/GeradorCsvTests.cs` | Arquivo novo: formato |
| `tests/Loja.Aplicacao.Testes/Pedidos/ExportarPedidosCsvTests.cs` | Arquivo novo: filtro, limite, dados pessoais e auditoria |

**`GeradorCsv`:**

| Cenário | Resultado esperado |
|---|---|
| Valor 1234,5 | `1234,50` |
| Nome com ponto e vírgula | Campo entre aspas |
| Nome com acento | Arquivo em UTF-8 com BOM |
| Data 05/01/2026 | `05/01/2026` |

**`ExportarPedidosCsv`:**

| Cenário | Resultado esperado |
|---|---|
| Filtro com 2.340 pedidos | Arquivo com o cabeçalho e 2.340 linhas, na ordem da tela |
| Filtro com 10.001 pedidos | `ExportacaoAcimaDoLimite(10001)`, sem carregar os pedidos |
| Filtro sem pedidos | `ExportacaoSemPedidos` |
| Pedido de cliente com CPF | O CPF não aparece no arquivo |
| Exportação concluída | Auditoria com o usuário, o filtro e a quantidade |

## Verificação manual

**Ambiente necessário:** homologação com a massa "pedidos-2025" e uma conta de Atendente.

| Ação | Esperado |
|---|---|
| Filtrar "Enviados" de 01/12/2025 a 31/12/2025 e clicar em "Exportar CSV" | Baixa `pedidos-2025-12-01-a-2025-12-31.csv`, com 2.340 linhas |
| Abrir o arquivo no Excel | Acentos e valores certos, uma coluna por campo |
| Filtrar o ano inteiro (12.800 pedidos) e exportar | Aviso pedindo para refinar o filtro |
| Entrar com uma conta sem a permissão | O botão não aparece; a ação responde 403 |
| Consultar a auditoria | Registro com o usuário, o filtro e 2.340 pedidos |

## Critérios de aceite

- [ ] O CSV traz os mesmos pedidos do filtro, na mesma ordem.
- [ ] Acima de 10.000 pedidos, ou sem pedidos, a exportação é recusada com a mensagem certa.
- [ ] O arquivo abre no Excel com acentos, colunas e valores corretos.
- [ ] O CPF não sai no arquivo.
- [ ] Só quem tem `Pedidos.Exportar` vê o botão e baixa o arquivo.
- [ ] Cada exportação fica registrada na auditoria.
- [ ] Os testes passam.

## Entrega

- Branch `feature/relatorios-tarefa-03`, derivada de `develop`.
