<#
.SYNOPSIS
    Instala a skill tcmrio-card-tarefa para o Claude Code e o GitHub Copilot (CLI e VS Code).

.DESCRIPTION
    Copia a pasta skills\tcmrio-card-tarefa para as duas pastas de skills do usuário:
      %USERPROFILE%\.agents\skills   lida pelo Copilot CLI e pelo Copilot do VS Code
      %USERPROFILE%\.claude\skills   lida pelo Claude Code e pelo Copilot do VS Code
    O Claude Code e o Copilot CLI não têm uma pasta pessoal em comum, por isso são duas.
    Se a skill já estiver instalada, a instalação anterior é substituída.

.PARAMETER Vincular
    Cria junções para esta pasta em vez de copiar. Assim, um "git pull" aqui
    já atualiza a skill instalada, sem rodar o script de novo.

.PARAMETER Projeto
    Instala só na pasta .claude\skills de um projeto, que o Claude Code e o Copilot
    (CLI e VS Code) leem. Use para disponibilizar a skill a todos que clonarem o projeto.

.EXAMPLE
    .\instalar.ps1

.EXAMPLE
    .\instalar.ps1 -Vincular

.EXAMPLE
    .\instalar.ps1 -Projeto D:\Projetos\meu-sistema
#>
param(
    [switch]$Vincular,
    [string]$Projeto
)

$ErrorActionPreference = 'Stop'

$origem = Join-Path $PSScriptRoot 'skills\tcmrio-card-tarefa'
if (-not (Test-Path (Join-Path $origem 'SKILL.md'))) {
    throw "Não encontrei a skill em $origem. Rode o script a partir da pasta do repositório."
}

if ($Projeto) {
    if (-not (Test-Path $Projeto -PathType Container)) {
        throw "A pasta do projeto não existe: $Projeto"
    }
    $bases = @(Join-Path (Resolve-Path $Projeto).Path '.claude\skills')
}
else {
    $bases = @(
        (Join-Path $HOME '.agents\skills'),
        (Join-Path $HOME '.claude\skills')
    )
}

# Apagar um destino que contém este repositório apagaria o próprio repositório.
foreach ($base in $bases) {
    $destino = Join-Path $base 'tcmrio-card-tarefa'
    if ($origem.StartsWith($destino + '\', [System.StringComparison]::OrdinalIgnoreCase)) {
        throw "Este repositório está dentro de $destino. Clone-o em outra pasta e rode o script de lá."
    }
}

foreach ($base in $bases) {
    $destino = Join-Path $base 'tcmrio-card-tarefa'
    New-Item -ItemType Directory -Force -Path $base | Out-Null

    # Get-Item, e não Test-Path, para achar também a junção que aponta para uma pasta que não existe mais.
    $existente = Get-Item -LiteralPath $destino -Force -ErrorAction SilentlyContinue
    if ($existente) {
        if ($existente.LinkType) {
            # Junção ou link simbólico: remove só o link, nunca o conteúdo para onde ele aponta.
            $existente.Delete()
        }
        else {
            Write-Host "Substituindo a instalação anterior em $destino"
            Remove-Item -LiteralPath $destino -Recurse -Force
        }
    }

    if ($Vincular) {
        New-Item -ItemType Junction -Path $destino -Target $origem | Out-Null
        Write-Host "Skill vinculada: $destino -> $origem"
    }
    else {
        Copy-Item $origem $destino -Recurse
        Write-Host "Skill copiada para $destino"
    }
}

Write-Host ''
if ($Vincular) {
    Write-Host 'Para atualizar, basta "git pull" nesta pasta.'
}
else {
    Write-Host 'Para atualizar, rode "git pull" e este script de novo.'
}
Write-Host ''
Write-Host 'Abra uma sessão nova (num Copilot CLI já aberto, basta /skills reload) e peça, por exemplo:'
Write-Host '  /tcmrio-card-tarefa docs/tarefas/2026-01-15-tarefa-03-exportar-pedidos-em-csv.md                (Claude Code)'
Write-Host '  Use a skill /tcmrio-card-tarefa para gerar o card de docs/tarefas/2026-01-15-tarefa-03-...md    (Copilot)'
