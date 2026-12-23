# O Revisor

Skill independente de revisão de código, adaptada da metodologia The Judge do Tech Leads Club.

## Conteúdo

- `SKILL.md`: instruções da skill.
- `references/`: padrões de revisão e voz dos comentários.
- `scripts/collect_context.py`: coleta contexto/diff via `gh` ou `glab`.
- `scripts/scan_bypasses.py`: identifica candidatos a bypass no diff.
- `scripts/review_gate.py`: valida deterministicamente `findings.json`.
- `scripts/publish_review.py`: gera preview e publica somente após confirmação do usuário na conversa.

## Requisitos

- Python 3.9+.
- Git.
- GitHub: GitHub CLI (`gh`) autenticado.
- GitLab Self-Managed: GitLab CLI (`glab`) autenticado no host, com escopo `api`, para coleta e publicação.
- Token GitLab não deve ser salvo nos arquivos da skill.

## Instalação

Copie a pasta `tcmrio-revisor` para o diretório de skills do agente. Exemplos:

- Claude Code: `.claude/skills/tcmrio-revisor/`
- Codex: `.agents/skills/tcmrio-revisor/` ou o diretório de skills configurado no ambiente.
- GitHub Copilot: `.github/skills/tcmrio-revisor/` quando suportado pela versão/ambiente.

Consulte a documentação do agente para o caminho global de skills.

## GitLab Self-Managed

```powershell
$env:GITLAB_HOST = "gitlab.suaempresa.com.br"
glab auth login --hostname gitlab.suaempresa.com.br
```

A coleta e a publicação usam a sessão do `glab`; não é preciso definir `GITLAB_TOKEN`. Se a variável existir, o `glab` a usa no lugar da sessão, e ela precisa ter escopo `api`.

## Fluxo

1. Execute `python scripts/collect_context.py --provider gitlab --mr 123`.
2. Faça as seis passagens descritas em `SKILL.md`.
3. Gere `findings.json`.
4. Execute `python scripts/review_gate.py findings.json`.
5. Execute `python scripts/publish_review.py findings.json` para preview.
6. Somente depois que o usuário confirmar a publicação na conversa, execute `python scripts/publish_review.py findings.json --publish`. O script publica sem pedir outra confirmação.

O modo padrão nunca publica.

## Limitações da primeira versão

- O coletor usa `gh`/`glab` para contexto e diff. No GitLab, os `diff_refs` gravados em `review-context.json` devem ser copiados para o `findings.json`; sem eles, a publicação é recusada.
- Discussões inline do GitLab são criadas em chamadas separadas; a API não oferece atomicidade para o conjunto. Uma falha pode resultar em publicação parcial, que será reportada.
- O script GitHub publica um review com evento `COMMENT`; o veredito técnico permanece no resumo. Aprovação/rejeição formal é intencionalmente desabilitada.
- Antes de uso em produção, valide os comandos `glab mr view --output json` e `glab mr diff` com a versão instalada do GitLab CLI e a versão do seu GitLab Self-Managed.

## Créditos e licença

Esta é uma adaptação independente baseada na metodologia e nos materiais The Judge do Tech Leads Club, de Felipe Rodrigues. O material original indica licença CC-BY-4.0. Atribuição preservada; as alterações desta adaptação são próprias. Verifique a licença de cada arquivo original antes de redistribuir partes não reescritas.
