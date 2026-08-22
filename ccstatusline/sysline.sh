#!/usr/bin/env bash
# Tercera linea de ccstatusline: CPU // RAM // bateria // clima
# Paleta Cyberpunk 2077. Se ejecuta en cada refresh, asi que todo es no-bloqueante:
# el clima sale de un cache en disco y se refresca en segundo plano.
#
# Env:
#   CCSL_WEATHER_LOC   ciudad fija (vacio = auto por IP)
#   CCSL_WEATHER_TTL   segundos de cache (default 1800)
#   CCSL_WEATHER_OFF   =1 para no mostrar clima (ni llamar a la red)
set -uo pipefail

TTL="${CCSL_WEATHER_TTL:-1800}"
LOC="${CCSL_WEATHER_LOC:-}"
CACHE="${TMPDIR:-/tmp}/ccsl-weather.cache"

Y=$'\033[38;2;252;238;10m'   # amarillo acido
C=$'\033[38;2;0;240;255m'    # cyan
R=$'\033[38;2;255;0;60m'     # rojo
M=$'\033[38;2;59;66;97m'     # apagado
G=$'\033[38;2;0;255;159m'    # verde neon
Z=$'\033[0m'
SEP="${R}//${Z}"

# color segun umbral: <warn verde, <danger amarillo, resto rojo
lvl() {
  local v=${1%%.*}
  if   (( v >= $3 )); then printf '%s' "$R"
  elif (( v >= $2 )); then printf '%s' "$Y"
  else                     printf '%s' "$G"; fi
}

# ── CPU: suma de %cpu por proceso, normalizada por nucleos ──
ncpu=$(sysctl -n hw.ncpu 2>/dev/null || echo 1)
cpu=$(ps -A -o %cpu 2>/dev/null | awk -v n="$ncpu" 'NR>1{s+=$1} END{v=s/n; if(v>100)v=100; printf "%.0f", v+0}')
cpu=${cpu:-0}

# ── RAM: (active + wired + comprimido) / total ──
psize=$(sysctl -n hw.pagesize 2>/dev/null || echo 4096)
total=$(sysctl -n hw.memsize 2>/dev/null || echo 0)
ram=$(vm_stat 2>/dev/null | awk -v ps="$psize" -v tot="$total" '
  /Pages active/                 {a=$3+0}
  /Pages wired down/             {w=$4+0}
  /Pages occupied by compressor/ {c=$5+0}
  END {if (tot>0) printf "%.0f", (a+w+c)*ps*100/tot; else print 0}')
ram=${ram:-0}

out="${M}CPU${Z} $(lvl "$cpu" 60 85)${cpu}%${Z} ${SEP} ${M}RAM${Z} $(lvl "$ram" 70 90)${ram}%${Z}"

# ── Bateria: se omite si no hay (equipo de escritorio) ──
batt_raw=$(pmset -g batt 2>/dev/null || true)
pct=$(printf '%s' "$batt_raw" | grep -oE '[0-9]+%' | head -1 | tr -d '%')
if [[ -n "$pct" ]]; then
  if printf '%s' "$batt_raw" | grep -q "'AC Power'"; then
    icon="🔌⚡"; col="$C"
  else
    icon="🔋"
    # invertido: bateria baja = rojo
    if   (( pct <= 15 )); then col="$R"
    elif (( pct <= 35 )); then col="$Y"
    else                       col="$G"; fi
  fi
  out+=" ${SEP} ${col}${icon}${pct}%${Z}"
fi

# ── Clima: cache en disco, refresco en segundo plano, nunca bloquea ──
if [[ "${CCSL_WEATHER_OFF:-0}" != "1" ]]; then
  now=$(date +%s)
  mtime=$(stat -f %m "$CACHE" 2>/dev/null || echo 0)
  if (( now - mtime > TTL )); then
    ( curl -fsS --max-time 5 "https://wttr.in/${LOC}?format=%c%t" 2>/dev/null \
        | tr -d '+\n' > "$CACHE.tmp" && mv "$CACHE.tmp" "$CACHE" ) >/dev/null 2>&1 &
  fi
  w=$(cat "$CACHE" 2>/dev/null || true)
  [[ -n "$w" ]] && out+=" ${SEP} ${C}${w}${Z}"
fi

printf '%s' "$out"
