#!/usr/bin/env bash
# Marca si Claude esta trabajando, para que la statusline lo muestre.
# Uso: busy.sh on|off   (el JSON del hook llega por stdin)
# Nunca imprime nada: el stdout de UserPromptSubmit se inyecta como contexto.
set -uo pipefail
mode="${1:-on}"
dir="$HOME/.cache/ccstatusline"; mkdir -p "$dir"
sid=$(cat 2>/dev/null | sed -n 's/.*"session_id"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -1)
[ -n "$sid" ] || sid=default
f="$dir/busy-$sid"
if [ "$mode" = off ]; then
  rm -f "$f"
else
  # la semilla se fija una vez por tanda: el asciimoji no cambia en cada frame
  [ -f "$f" ] && touch "$f" || printf '%s' "$RANDOM" > "$f"
fi
exit 0
