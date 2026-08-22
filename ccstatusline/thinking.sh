#!/usr/bin/env bash
# Widget: asciimoji rotativo mientras Claude trabaja. Vacio si esta ocioso.
# Sin animacion: la cara cambia cada 10s, en sincro con statusLine.refreshInterval.
set -uo pipefail
json=$(cat 2>/dev/null)
sid=$(printf '%s' "$json" | sed -n 's/.*"session_id"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -1)
[ -n "$sid" ] || sid=default
f="$HOME/.cache/ccstatusline/busy-$sid"
[ -f "$f" ] || exit 0

now=$(date +%s)
mtime=$(stat -f %m "$f" 2>/dev/null || echo 0)
# si quedo colgado (hook Stop que no corrio), se limpia solo
if (( now - mtime > 900 )); then rm -f "$f"; exit 0; fi

FACES=(
  'ᕕ( ᐛ )ᕗ' '(づ｡◕‿‿◕｡)づ' '¯\_(ツ)_/¯' '(☞ﾟヮﾟ)☞' 'ヽ(•‿•)ノ'
  '⊂(◉‿◉)つ' '(ノ◕ヮ◕)ノ*:･ﾟ✧' 'ლ(ಠ益ಠლ)' '( ͡° ͜ʖ ͡°)' '¯\(°_o)/¯'
  '(╯°□°)╯' 'ᕦ(ò_óˇ)ᕤ' '(•_•)' '(⌐■_■)' '\(^o^)/'
)
# la semilla desfasa cada sesion; el bucket de 5s hace rotar la cara
seed=$(cat "$f" 2>/dev/null); seed=${seed//[^0-9]/}; seed=${seed:-0}
face="${FACES[$(( (seed + now / 10) % ${#FACES[@]} ))]}"

Y=$'\033[38;2;252;238;10m'; Z=$'\033[0m'   # amarillo acido del tema Cyberpunk 2077
printf '%s%s%s' "$Y" "$face" "$Z"
