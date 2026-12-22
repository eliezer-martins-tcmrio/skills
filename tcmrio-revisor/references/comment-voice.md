# Voz dos comentários

Use este guia antes de escrever o resumo ou qualquer comentário.

## Estrutura

1. A primeira linha declara o problema e a localização. Comece com o emoji de severidade e termine a primeira frase com `arquivo:linha`.
2. A correção vem em seguida. Prefira, nesta ordem: padrão já existente no repositório, biblioteca padrão, recurso nativo da plataforma, dependência instalada, alteração mínima.
3. Explique a causa raiz, não apenas o sintoma.
4. Correções com várias etapas devem ser numeradas, com no máximo cinco ações.
5. Se a recomendação for remover algo, explique o que deve ser omitido e em qual condição faria sentido adicioná-lo.
6. Perguntas terminam com uma solicitação concreta e respondível.
7. Seja conciso: normalmente até quatro linhas. Limite rígido de 900 caracteres e 10 linhas para blocker/should-fix; 400 caracteres para nit.

## Tom

- Respeite a competência e o tempo de quem escreveu o código.
- Faça perguntas genuínas quando o contexto local puder justificar a decisão.
- Não use elogios como preenchimento.
- Não atribua descuido ao autor.
- Não faça palestra sobre conceitos que o próprio diff demonstra que o autor conhece.
- Descreva a severidade de forma objetiva, sem dramatização.
- Não use ponto de exclamação, travessão longo ou travessão médio.

## Evite

- "obviamente", "simplesmente", "ademais", "parabéns", "desculpe", "ótimo trabalho", "espero que ajude".
- "vale ressaltar", "vale a pena notar", "fique à vontade", "você esqueceu".
- "great job", "nice work", "hope this helps", "let me know", "feel free".
- Aberturas como "deixa eu", "primeiramente", "olhando", "sure", "first".
- Construções artificiais como "não apenas X, mas Y".
- Comentários que apenas repetem o que o código já diz.

## Exemplos

Ruim:
"Ótimo trabalho! Talvez seja interessante considerar validar esse valor."

Bom:
"🟠 O valor pode chegar negativo por `CalculateBalance` (src/Finance/Balance.cs:84). A persistência aceita o estado inválido e afeta o saldo exibido. Reutilize a validação de domínio já aplicada em `CreateBalance`."

Ruim:
"Considere se esse comentário é necessário."

Bom:
"🟡 O comentário em `Worker.cs:57` apenas repete a instrução seguinte. Remova-o; o código já expressa a operação."
