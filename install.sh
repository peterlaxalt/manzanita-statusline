#!/usr/bin/env bash
# Installs the Manzanita status line into Claude Code (~/.claude).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$HOME/.claude/hooks"
cp "$here/manzanita-statusline.js" "$HOME/.claude/hooks/manzanita-statusline.js"
node -e '
const fs = require("fs"), f = process.env.HOME + "/.claude/settings.json";
const s = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {};
s.statusLine = { type: "command", command: "node \"" + process.env.HOME + "/.claude/hooks/manzanita-statusline.js\"" };
fs.writeFileSync(f, JSON.stringify(s, null, 2) + "\n");
'
echo "Manzanita status line installed. It shows on Claude Code's next redraw."
