#!/bin/sh
# Instala a skill tcmrio-diagrama-banco para o Claude Code e o GitHub Copilot (CLI e VS Code).
#
# Copia skills/tcmrio-diagrama-banco para as duas pastas de skills do usuário:
#   ~/.agents/skills   lida pelo Copilot CLI e pelo Copilot do VS Code
#   ~/.claude/skills   lida pelo Claude Code e pelo Copilot do VS Code
# Se a skill já estiver instalada, a instalação anterior é substituída.
#
# Uso:
#   sh instalar.sh                      copia para as duas pastas
#   sh instalar.sh --vincular           cria links: "git pull" aqui já atualiza a skill
#   sh instalar.sh --projeto <pasta>    instala só em <pasta>/.claude/skills

set -eu

uso() {
    sed -n '2,12p' "$0" | sed 's/^# \{0,1\}//'
}

vincular=0
projeto=""
while [ $# -gt 0 ]; do
    case "$1" in
        --vincular) vincular=1 ;;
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

origem="$(cd "$(dirname "$0")" && pwd)/skills/tcmrio-diagrama-banco"
[ -f "$origem/SKILL.md" ] || { echo "Não encontrei a skill em $origem." >&2; exit 1; }

if [ -n "$projeto" ]; then
    [ -d "$projeto" ] || { echo "A pasta do projeto não existe: $projeto" >&2; exit 1; }
    bases="$(cd "$projeto" && pwd)/.claude/skills"
else
    bases="$HOME/.agents/skills
$HOME/.claude/skills"
fi

# Apagar um destino que contém este repositório apagaria o próprio repositório.
# Compara os caminhos resolvidos (pwd -P): o mesmo lugar pode ter dois nomes.
origem_real="$(cd "$origem" && pwd -P)"
echo "$bases" | while IFS= read -r base; do
    destino="$base/tcmrio-diagrama-banco"
    if [ -d "$destino" ] && [ ! -L "$destino" ]; then
        case "$origem_real/" in
            "$(cd "$destino" && pwd -P)"/*)
                echo "Este repositório está dentro de $destino. Clone-o em outra pasta e rode o script de lá." >&2
                exit 1
                ;;
        esac
    fi
done || exit 1

echo "$bases" | while IFS= read -r base; do
    destino="$base/tcmrio-diagrama-banco"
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
    else
        cp -R "$origem" "$destino"
        echo "Skill copiada para $destino"
    fi
done

echo
if [ "$vincular" -eq 1 ]; then
    echo 'Para atualizar, basta "git pull" nesta pasta.'
else
    echo 'Para atualizar, rode "git pull" e este script de novo.'
fi
echo
echo 'Abra uma sessão nova (num Copilot CLI já aberto, basta /skills reload) e peça, por exemplo:'
echo '  /tcmrio-diagrama-banco docs/db/schemas/pedidos.svg                                        (Claude Code)'
echo '  Use a skill /tcmrio-diagrama-banco para gerar a página de docs/db/schemas/pedidos.svg     (Copilot)'
