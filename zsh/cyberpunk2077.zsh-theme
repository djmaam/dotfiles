# Cyberpunk 2077 — tema oh-my-zsh a juego con la statusline de Claude Code
# Amarillo #FCEE0A · cyan #00F0FF · rojo #FF003C · apagado #3B4261 · verde #00FF9F
# Formato:  ▰ dir // ⎇ rama ✗ ❯

CP_Y=$'%{\e[38;2;252;238;10m%}'
CP_C=$'%{\e[38;2;0;240;255m%}'
CP_R=$'%{\e[38;2;255;0;60m%}'
CP_M=$'%{\e[38;2;59;66;97m%}'
CP_G=$'%{\e[38;2;0;255;159m%}'
CP_Z=$'%{\e[0m%}'

PROMPT="${CP_Y}▰${CP_Z} ${CP_C}%c${CP_Z} \$(git_prompt_info)"
PROMPT+="%(?.${CP_Y}.${CP_R})❯${CP_Z} "

ZSH_THEME_GIT_PROMPT_PREFIX="${CP_R}//${CP_Z} ${CP_M}⎇${CP_Z} ${CP_Y}"
ZSH_THEME_GIT_PROMPT_SUFFIX="${CP_Z} "
ZSH_THEME_GIT_PROMPT_DIRTY=" ${CP_R}✗${CP_Z}"
ZSH_THEME_GIT_PROMPT_CLEAN=" ${CP_G}✓${CP_Z}"
