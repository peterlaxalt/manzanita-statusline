#!/usr/bin/env bash
# Installs the Manzanita status line for Claude Code and/or Codex.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
target="${1:-all}"
case "$target" in
  all|claude|codex) ;;
  *) echo "Usage: $0 [all|claude|codex]" >&2; exit 2 ;;
esac

install_claude() {
  mkdir -p "$HOME/.claude/hooks"
  cp "$here/manzanita-statusline.js" "$HOME/.claude/hooks/manzanita-statusline.js"
  cp "$here/manzanita-context-meter.js" "$HOME/.claude/hooks/manzanita-context-meter.js"
  node -e '
const fs = require("fs"), f = process.env.HOME + "/.claude/settings.json";
const s = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {};
s.statusLine = { type: "command", command: "node \"" + process.env.HOME + "/.claude/hooks/manzanita-statusline.js\"" };
fs.writeFileSync(f, JSON.stringify(s, null, 2) + "\n");
'
  echo "Manzanita status line installed for Claude Code. It shows on Claude Code's next redraw."
}

install_codex() {
  command -v codex >/dev/null
  command -v node >/dev/null
  local codex_dir="${CODEX_HOME:-$HOME/.codex}"
  mkdir -p "$codex_dir/hooks"
  codex_dir="$(cd "$codex_dir" && pwd -P)"
  cp "$here/codex-statusline.js" "$codex_dir/hooks/codex-statusline.js"
  cp "$here/manzanita-context-meter.js" "$codex_dir/hooks/manzanita-context-meter.js"
  codex mcp add manzanita-statusline -- "$(command -v node)" "$codex_dir/hooks/codex-statusline.js"
  echo "In a new Codex session, open /statusline and choose Manzanita as the provider."
}

case "$target" in
  claude) install_claude ;;
  codex) install_codex ;;
  all)
    install_claude
    if command -v codex >/dev/null; then
      install_codex
    fi
    ;;
esac
