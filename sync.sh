#!/usr/bin/env bash
# Trae al repo la configuracion que hoy esta en el sistema.
# Uso: ./sync.sh   (despues: git diff, git commit)
set -euo pipefail
D="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
port() { sed "s|$HOME|__HOME__|g" "$1" > "$2"; }

port "$HOME/.claude/settings.json"              "$D/claude/settings.json"
port "$HOME/.config/ccstatusline/settings.json" "$D/ccstatusline/settings.json"
rm -f "$D"/ccstatusline/themes/*.json
for f in "$HOME"/.config/ccstatusline/themes/*.json; do
  port "$f" "$D/ccstatusline/themes/$(basename "$f")"
done
for f in theme sysline.sh busy.sh thinking.sh; do
  port "$HOME/.config/ccstatusline/$f" "$D/ccstatusline/$f"
done
port "$HOME/.zshrc" "$D/zsh/zshrc"
cp "$HOME/.oh-my-zsh/custom/themes/cyberpunk2077.zsh-theme" "$D/zsh/"
cp "$HOME/.warp/themes/cyberpunk-2077.yaml"                 "$D/warp/themes/"
echo "sincronizado. revisa con: git -C $D diff"
