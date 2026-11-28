#!/usr/bin/env bash
# Trae al repo la configuracion que hoy esta en el sistema.
# Uso: ./sync.sh   (despues: git diff, git commit)
set -euo pipefail
D="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
port() { sed "s|$HOME|__HOME__|g" "$1" > "$2"; }

# settings.json de Claude Code: se quitan las preferencias personales antes de
# guardarlas. El repo es publico y estas claves no hacen a la estetica.
#   theme                     -> puede revelar daltonismo
#   tui / *NotifEnabled / skipWorkflowUsageWarning -> gustos, no configuracion
#   autoMode                  -> nombra repos privados, dominios de prod y secrets
PRIVADAS='theme tui inputNeededNotifEnabled agentPushNotifEnabled skipWorkflowUsageWarning autoMode'
python3 - "$HOME/.claude/settings.json" "$D/claude/settings.json" "$HOME" "$PRIVADAS" <<'PY'
import json, sys
src, dst, home, privadas = sys.argv[1:5]
d = json.load(open(src))
for k in privadas.split():
    d.pop(k, None)
json.dump(d, open(dst, 'w'), indent=2)
s = open(dst).read().replace(home, '__HOME__')
open(dst, 'w').write(s)
PY

port "$HOME/.config/ccstatusline/settings.json" "$D/ccstatusline/settings.json"
rm -f "$D"/ccstatusline/themes/*.json
for f in "$HOME"/.config/ccstatusline/themes/*.json; do
  port "$f" "$D/ccstatusline/themes/$(basename "$f")"
done
for f in theme sysline.sh busy.sh thinking.sh; do
  port "$HOME/.config/ccstatusline/$f" "$D/ccstatusline/$f"
done
port "$HOME/.zshrc" "$D/zsh/zshrc"
port "$HOME/.config/ghostty/config" "$D/ghostty/config"
port "$HOME/.config/zed/settings.json" "$D/zed/settings.json"

# VS Code: se quita el ID del proyecto de Google Cloud antes de guardarlo.
# No es una credencial, pero identifica la cuenta y el repo es publico.
port "$HOME/Library/Application Support/Code/User/settings.json" "$D/vscode/settings.json"
python3 - "$D/vscode/settings.json" <<'PYEOF'
import re, sys, pathlib
p = pathlib.Path(sys.argv[1])
p.write_text(re.sub(r'("geminicodeassist\.project"\s*:\s*)"[^"]*"',
                    r'\1"__TU_PROYECTO_GCP__"', p.read_text()))
PYEOF
cp "$HOME/.oh-my-zsh/custom/themes/cyberpunk2077.zsh-theme" "$D/zsh/"
cp "$HOME/.warp/themes/cyberpunk-2077.yaml"                 "$D/warp/themes/"

# herdr (TUI) y Herdr app: tema/layout/mod cyberpunk. Los .d.ts y jsconfig los genera la app.
port "$HOME/.config/herdr/config.toml" "$D/herdr/config.toml"
H="$HOME/.config/herdr-app"
cp "$H/themes/cyberpunk.json" "$D/herdr-app/themes/"
cp "$H/layouts/cyberpunk.json" "$H/layouts/cyberpunk.svg" "$D/herdr-app/layouts/"
rsync -a --delete --exclude '*.orig' --exclude '*.d.ts' --exclude jsconfig.json \
  "$H/mods/cyberpunk/" "$D/herdr-app/mods/cyberpunk/"

# red de seguridad: si alguna clave privada sobrevivio, avisar fuerte
if grep -qE '"(theme|tui|inputNeededNotifEnabled|agentPushNotifEnabled|skipWorkflowUsageWarning|autoMode)"' "$D/claude/settings.json"; then
  echo "AVISO: quedo una clave privada en claude/settings.json — revisar antes de commitear" >&2
fi
if grep -qE 'gen-lang-client-[0-9]+' "$D/vscode/settings.json"; then
  echo "AVISO: quedo el ID de proyecto GCP en vscode/settings.json — revisar antes de commitear" >&2
fi
echo "sincronizado. revisa con: git -C $D diff"
