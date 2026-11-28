# Lo que .zshrc necesita para arrancar sin errores en una maquina nueva.
# Uso: brew bundle --file=Brewfile
brew "zsh-autosuggestions"
brew "zsh-syntax-highlighting"
brew "fzf"
brew "zoxide"
brew "eza"
brew "bat"
brew "ripgrep"

# Fuente activa de Ghostty. Sin esto, font-family cae al default en silencio.
cask "font-monaspace-nf"

# Observabilidad de gasto en tokens de AI. TUI + app de menubar (codeburn menubar).
# El Capacity Dock necesita >= 0.9.24 (usa el subcomando `codeburn quota`).
brew "codeburn"

# Agente de Google en terminal, binario `agy`. Reemplaza a gemini-cli, que dejo de
# atender cuentas consumer el 18-jun-2026 y tiene el formula de brew deprecado.
cask "antigravity-cli"

# Agente de OpenAI en terminal, binario `codex`. Build Rust nativo, sin node.
# El cask no tiene auto_updates: se actualiza con `brew upgrade`.
cask "codex"

# Multiplexer de agentes AI en terminal, binario `herdr`.
brew "herdr"

# App de escritorio de Herdr (terminales + agentes). Se actualiza sola (auto_updates).
# Usa el layout cyberpunk de herdr-app/. Se instala en /Applications.
cask "herdr-app"
