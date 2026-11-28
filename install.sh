#!/usr/bin/env bash
# Instala estos dotfiles en el sistema. Hace backup de todo lo que pisa.
# Uso: ./install.sh
set -euo pipefail
D="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STAMP=$(date +%Y%m%d-%H%M%S)

put() { # put <origen-en-repo> <destino>
  local src="$D/$1" dst="$2"
  mkdir -p "$(dirname "$dst")"
  [ -e "$dst" ] && cp "$dst" "$dst.bak-$STAMP" && echo "  backup: $dst.bak-$STAMP"
  sed "s|__HOME__|$HOME|g" "$src" > "$dst"
  echo "  -> $dst"
}

echo "Claude Code"
put claude/settings.json "$HOME/.claude/settings.json"

echo "ccstatusline"
put ccstatusline/settings.json "$HOME/.config/ccstatusline/settings.json"
for f in "$D"/ccstatusline/themes/*.json; do
  put "ccstatusline/themes/$(basename "$f")" "$HOME/.config/ccstatusline/themes/$(basename "$f")"
done
for f in theme sysline.sh busy.sh thinking.sh; do
  put "ccstatusline/$f" "$HOME/.config/ccstatusline/$f"
  chmod +x "$HOME/.config/ccstatusline/$f"
done

echo "Homebrew (lo que .zshrc necesita para cargar)"
if command -v brew >/dev/null; then
  brew bundle --file="$D/Brewfile"
else
  echo "  AVISO: no hay brew — .zshrc va a fallar al sourcear los plugins" >&2
fi

echo "zsh"
put zsh/zshrc "$HOME/.zshrc"
put zsh/cyberpunk2077.zsh-theme "$HOME/.oh-my-zsh/custom/themes/cyberpunk2077.zsh-theme"

echo "Warp"
put warp/themes/cyberpunk-2077.yaml "$HOME/.warp/themes/cyberpunk-2077.yaml"

echo "herdr"
put herdr/config.toml "$HOME/.config/herdr/config.toml"

echo "Herdr app (layout cyberpunk)"
H="$HOME/.config/herdr-app"
if [ -f "$H/AGENTS.md" ]; then
  put herdr-app/themes/cyberpunk.json "$H/themes/cyberpunk.json"
  put herdr-app/layouts/cyberpunk.json "$H/layouts/cyberpunk.json"
  mkdir -p "$H/layouts" && cp "$D/herdr-app/layouts/cyberpunk.svg" "$H/layouts/"
  mkdir -p "$H/mods/cyberpunk" && cp -R "$D/herdr-app/mods/cyberpunk/." "$H/mods/cyberpunk/"
  echo "  -> $H/mods/cyberpunk/"
else
  echo "  AVISO: Herdr app no esta instalada o nunca se abrio — salteado" >&2
fi

echo "Ghostty"
put ghostty/config "$HOME/.config/ghostty/config"

echo "Zed"
put zed/settings.json "$HOME/.config/zed/settings.json"

echo "VS Code"
put vscode/settings.json "$HOME/Library/Application Support/Code/User/settings.json"

echo "iTerm2"
mkdir -p "$HOME/Downloads"
cp "$D/iterm2/Cyberpunk 2077.itermcolors" "$HOME/Downloads/"
echo "  -> ~/Downloads/Cyberpunk 2077.itermcolors"

cat <<'EOF'

Falta a mano:
  1. bun add -g ccstatusline          (la statusline apunta a ~/.bun/bin/ccstatusline)
  2. Warp:    Settings > Appearance > Themes > Cyberpunk 2077
  3. iTerm2:  abrir ~/Downloads/"Cyberpunk 2077.itermcolors" y elegirlo en
              Preferences > Profiles > Colors > Color Presets
  3a. VS Code: "geminicodeassist.project" queda como __TU_PROYECTO_GCP__.
      Poner el ID real, o borrar la clave si no usas Gemini Code Assist.
  3b. Fuente en Warp e iTerm2: "Monaspace Krypton NF" a 13pt.
      No se puede versionar — vive dentro del plist de prefs de cada app.
      Warp:   Settings > Appearance > Text > Font  (escribi "Mona" para filtrar)
      iTerm2: Settings > Profiles > Text > Font
      Ghostty no hace falta: ya va en ghostty/config.
  3c. Herdr app: curl -fsSL https://releases.herdr.dev/app/install.sh | sh
      abrirla una vez, correr ./install.sh de nuevo, y elegir
      Settings > Look > Layout > cyberpunk
  4. Abrir una ventana nueva de Claude Code (los hooks se cargan al arrancar)
EOF
