<#
.SYNOPSIS
    Instala a skill video-motion-graphics para o Claude Code e o GitHub Copilot.

.DESCRIPTION
    Copia a pasta skills\video-motion-graphics para a pasta de skills do usuário:
    ~/.claude/skills por padrão, ou ~/.copilot/skills com -Copilot.
    Se a skill já estiver instalada, a instalação anterior é substituída.
    No fim, confere o ambiente (Node, navegador, ffmpeg e voz) e diz o que falta.

.PARAMETER Vincular
    Cria uma junção para esta pasta em vez de copiar. Assim, um "git pull" aqui
    já atualiza a skill instalada, sem rodar o script de novo.

.PARAMETER Projeto
    Instala na pasta .claude\skills de um projeto (.github\skills com -Copilot).
    Use para disponibilizar a skill a todos que clonarem aquele projeto.

.PARAMETER Copilot
    Instala para o GitHub Copilot (CLI e VS Code), em vez do Claude Code.
    Na instalação pessoal do CLI, respeita COPILOT_HOME quando definido.

.PARAMETER Dependencias
    Também instala o que falta para gerar os vídeos: o ffmpeg (pelo winget) e o
    pacote edge-tts da narração (pelo pip, na conta do usuário). O winget pode
    pedir que você aceite os termos do pacote.

.EXAMPLE
    .\instalar.ps1

.EXAMPLE
    .\instalar.ps1 -Vincular -Dependencias

.EXAMPLE
    .\instalar.ps1 -Projeto D:\Projetos\meu-sistema

.EXAMPLE
    .\instalar.ps1 -Copilot -Vincular
#>
param(
    [switch]$Vincular,
    [string]$Projeto,
    [switch]$Dependencias,
    [switch]$Copilot
)

$ErrorActionPreference = 'Stop'

$origem = Join-Path $PSScriptRoot 'skills\video-motion-graphics'
if (-not (Test-Path (Join-Path $origem 'SKILL.md'))) {
    throw "Não encontrei a skill em $origem. Rode o script a partir da pasta do repositório."
}

if ($Projeto) {
    if (-not (Test-Path $Projeto -PathType Container)) {
        throw "A pasta do projeto não existe: $Projeto"
    }
    $pastaSkills = if ($Copilot) { '.github\skills' } else { '.claude\skills' }
    $base = Join-Path (Resolve-Path $Projeto) $pastaSkills
}
elseif ($Copilot) {
    $copilotHome = if ($env:COPILOT_HOME) { $env:COPILOT_HOME } else { Join-Path $HOME '.copilot' }
    $base = Join-Path $copilotHome 'skills'
}
else {
    $base = Join-Path $HOME '.claude\skills'
}
$destino = Join-Path $base 'video-motion-graphics'

New-Item -ItemType Directory -Force -Path $base | Out-Null

if (Test-Path $destino) {
    $existente = Get-Item $destino -Force
    if ($existente.LinkType) {
        # Junção ou link simbólico: remove só o link, nunca o conteúdo para onde ele aponta.
        $existente.Delete()
    }
    else {
        Write-Host "Substituindo a instalação anterior em $destino"
        Remove-Item $destino -Recurse -Force
    }
}

if ($Vincular) {
    New-Item -ItemType Junction -Path $destino -Target $origem | Out-Null
    Write-Host "Skill vinculada: $destino -> $origem"
    Write-Host 'Para atualizar, basta "git pull" nesta pasta.'
}
else {
    Copy-Item $origem $destino -Recurse
    Write-Host "Skill copiada para $destino"
    Write-Host 'Para atualizar, rode "git pull" e este script de novo.'
}

if ($Dependencias) {
    Write-Host ''
    if (Get-Command ffmpeg -ErrorAction SilentlyContinue) {
        Write-Host 'ffmpeg: já está no PATH.'
    }
    elseif (Get-Command winget -ErrorAction SilentlyContinue) {
        Write-Host 'Instalando o ffmpeg pelo winget...'
        winget install --id Gyan.FFmpeg -e
        Write-Host 'Abra um terminal novo para o ffmpeg entrar no PATH.'
    }
    else {
        Write-Host 'Sem o winget: baixe o ffmpeg em https://www.gyan.dev/ffmpeg/builds/ e ponha a pasta bin no PATH.'
    }
    if (Get-Command python -ErrorAction SilentlyContinue) {
        Write-Host 'Instalando o edge-tts (narração) na conta do usuário...'
        python -m pip install --user --upgrade edge-tts
    }
    else {
        Write-Host 'Sem o Python: a narração precisa dele. Instale o Python 3 e rode: python -m pip install --user edge-tts'
    }
}

Write-Host ''
if (Get-Command node -ErrorAction SilentlyContinue) {
    Write-Host 'Conferindo o ambiente:'
    node (Join-Path $destino 'scripts\ambiente.mjs')
}
else {
    Write-Host 'Node não encontrado: instale o Node 22 ou mais novo (https://nodejs.org).'
}

Write-Host ''
$agente = if ($Copilot) { 'GitHub Copilot (CLI ou chat no modo agente do VS Code)' } else { 'Claude Code' }
Write-Host "Abra uma nova sessão do $agente e peça, por exemplo:"
Write-Host '  "faça um vídeo tutorial de como emitir a certidão no sistema X, com narração"'
Write-Host '  /video-motion-graphics vídeo curto de apresentação do novo portal'
if ($Copilot) {
    Write-Host 'No Copilot CLI, confira a instalação com: copilot skill list'
}
