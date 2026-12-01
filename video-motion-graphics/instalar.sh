#!/bin/sh
# Instala a skill video-motion-graphics para o Claude Code e o GitHub Copilot.
#
# Copia skills/video-motion-graphics para ~/.claude/skills por padrão, ou para
# ~/.copilot/skills com --copilot (respeita COPILOT_HOME no CLI). Se já instalada,
# substitui a instalação anterior. No fim, confere o ambiente e diz o que falta.
#
# Uso:
#   ./instalar.sh                      copia para ~/.claude/skills
#   ./instalar.sh --copilot            copia para ~/.copilot/skills
#   ./instalar.sh --vincular           cria um link: "git pull" aqui já atualiza a skill
#   ./instalar.sh --projeto <pasta>    instala em <pasta>/.claude/skills (.github/skills com --copilot)

set -eu

uso() {
    sed -n '2,/^$/p' "$0" | sed 's/^# \{0,1\}//'
}

vincular=0
copilot=0
projeto=""
while [ $# -gt 0 ]; do
    case "$1" in
        --vincular) vincular=1 ;;
        --copilot) copilot=1 ;;
        --projeto)
            [ $# -ge 2 ] || { echo "Falta a pasta depois de --projeto." >&2; exit 1; }
            projeto="$2"
            shift
            ;;
        -h|--help) uso; exit 0 ;;
        *) echo "Opção desconhecida: $1" >&2; uso >&2; exit 1 ;;
    esac
    shift
done

origem="$(cd "$(dirname "$0")" && pwd)/skills/video-motion-graphics"
[ -f "$origem/SKILL.md" ] || { echo "Não encontrei a skill em $origem." >&2; exit 1; }

pasta_skills=".claude/skills"
agente="Claude Code"
if [ "$copilot" -eq 1 ]; then
    pasta_skills=".github/skills"
    agente="GitHub Copilot (CLI ou chat no modo agente do VS Code)"
fi

if [ -n "$projeto" ]; then
    [ -d "$projeto" ] || { echo "A pasta do projeto não existe: $projeto" >&2; exit 1; }
    base="$(cd "$projeto" && pwd)/$pasta_skills"
elif [ "$copilot" -eq 1 ]; then
    base="${COPILOT_HOME:-"$HOME/.copilot"}/skills"
else
    base="$HOME/.claude/skills"
fi
destino="$base/video-motion-graphics"

mkdir -p "$base"

if [ -L "$destino" ]; then
    # Link: remove só o link, nunca o conteúdo para onde ele aponta.
    rm "$destino"
elif [ -e "$destino" ]; then
    echo "Substituindo a instalação anterior em $destino"
    rm -rf "$destino"
fi

if [ "$vincular" -eq 1 ]; then
    ln -s "$origem" "$destino"
    echo "Skill vinculada: $destino -> $origem"
    echo 'Para atualizar, basta "git pull" nesta pasta.'
else
    cp -R "$origem" "$destino"
    echo "Skill copiada para $destino"
    echo 'Para atualizar, rode "git pull" e este script de novo.'
fi

echo
if command -v node >/dev/null 2>&1; then
    echo 'Conferindo o ambiente:'
    node "$destino/scripts/ambiente.mjs" || true
else
    echo 'Node não encontrado: instale o Node 22 ou mais novo (https://nodejs.org).'
fi
echo
echo 'Para o que faltar: ffmpeg com "brew install ffmpeg" (macOS) ou "sudo apt install ffmpeg" (Debian/Ubuntu);'
echo 'narração com "python3 -m pip install --user edge-tts".'

echo
echo "Abra uma nova sessão do $agente e peça, por exemplo:"
echo '  "faça um vídeo tutorial de como emitir a certidão no sistema X, com narração"'
echo '  /video-motion-graphics vídeo curto de apresentação do novo portal'
if [ "$copilot" -eq 1 ]; then
    echo 'No Copilot CLI, confira a instalação com: copilot skill list'
fi
