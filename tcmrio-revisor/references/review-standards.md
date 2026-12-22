# Padrões de revisão

A geração de candidatos prioriza recall; a verificação prioriza precisão. Levante hipóteses durante as passagens e elimine sem evidência na etapa de verificação.

## Passagem A: correção e lógica

Procure caminhos de falha concretos: invariantes violadas, estados parciais, limites incorretos, falhas assíncronas ignoradas, concorrência com interleaving demonstrável e vazamento de recursos no caminho de erro.

Não sinalize entradas que o sistema não consegue produzir, estados impossíveis pelas camadas anteriores ou cenários hipotéticos de "e se no futuro".

## Passagem B: segurança

Barra: confiança alta de explorabilidade real e introdução pelo PR/MR. Problemas preexistentes são listados no resumo, nunca como comentário inline.

Categorias:
- injeção SQL, comandos, templates, NoSQL, XXE e path traversal;
- autenticação, autorização, escalonamento de privilégio, sessão e JWT;
- credenciais hardcoded, criptografia fraca, aleatoriedade inadequada e bypass de validação de certificado;
- exposição de PII/segredos em logs, mensagens ou URLs;
- desserialização insegura e SSRF quando o atacante controla host ou protocolo.

Não reporte:
1. DoS ou esgotamento de recursos sem uma política explícita do projeto.
2. Segredos em disco quando protegidos por controles apropriados.
3. Validação ausente sem impacto de segurança demonstrado.
4. Hardening ausente sem caminho de exploração.
5. Corridas teóricas ou timing attacks sem impacto concreto.
6. Dependências antigas sem advisory aplicável à versão exata introduzida.
7. Problemas de memória impossíveis na linguagem utilizada.
8. Fixtures e arquivos exclusivamente de teste.
9. Spoofing de logs sem impacto demonstrado.
10. SSRF em que o atacante controla apenas o path.
11. Conteúdo controlado por usuário inserido em prompts de IA, sem outro vetor demonstrado.
12. Injeção/DoS por regex sem impacto concreto no escopo.
13. Problemas encontrados somente em documentação.
14. Ausência de logs de auditoria sem requisito explícito.

Premissas:
- Variáveis de ambiente e flags CLI são confiáveis, salvo se o projeto demonstrar o contrário.
- UUIDs são não adivinháveis.
- Registrar URLs é aceitável; registrar segredos de alto valor em texto claro não é.
- Frameworks web normalmente escapam saída por padrão; sinalize bypasses explícitos de escaping.
- Problemas web de baixo sinal exigem caminho de exploração rastreável e confiança muito alta.

## Passagem C: estrutura e manutenção

Procure simplificações que removam conceitos, ramos, helpers ou camadas, não apenas movam complexidade.

- **Code judo:** uma reformulação pode eliminar ramificações inteiras?
- **Tamanho de arquivo:** uma mudança que cruza 1.000 linhas exige justificativa estrutural forte e organização clara.
- **Crescimento de spaghetti:** condicionais ad hoc, casos especiais dispersos e flags que contaminam fluxos não relacionados são regressões.
- **Simplicidade:** evite mecanismos genéricos que escondem formatos simples, wrappers sem valor e abstrações identidade.
- **Tipos e fronteiras:** questione `any`, `unknown`, casts e opcionalidade desnecessária quando escondem invariantes.
- **Camada canônica:** lógica de feature deve ficar no módulo que já possui o conceito; evite duplicar helpers.
- **Orquestração e atomicidade:** procure serialização desnecessária e atualizações relacionadas que deixam estado parcial.

Prioridade:
1. regressões estruturais;
2. simplificações importantes não aproveitadas;
3. crescimento de condicionais;
4. fronteiras e contratos;
5. tamanho e decomposição;
6. modularidade;
7. legibilidade.

Não produza nit de estilo quando houver problema estrutural de prioridade maior no mesmo bloco.

## Passagem D: AI slop e comentários inúteis

Sinalize comentários que narram o que a linha faz, código comentado, documentação prolixa sem informação, `try/catch` defensivo em caminho confiável, wrappers especulativos e abstrações sem caso de uso atual.

Um comentário deve explicar por quê, uma restrição, trade-off ou como algo não óbvio funciona.

## Passagem E: alegações da descrição

Toda alegação de correção, melhoria de performance, segurança ou comportamento precisa de evidência: teste, reprodução ou medição. Sem evidência, formule pergunta objetiva; não declare que a mudança falhou sem comprovação.

## Passagem F: bypasses, duplicação e gambiarras

Avalie hits do `scan_bypasses.py`: supressões, testes desativados, bypass TLS/tipos, erros engolidos, sincronização por sleep, HTML inseguro, duplicação, valores mágicos e workarounds sem justificativa. Um hit não é automaticamente defeito; julgue o contexto.
