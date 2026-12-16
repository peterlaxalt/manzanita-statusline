# Manzanita status line

A status line for Claude Code:

```
opus 5.5 • pie ●●●●••••••••••••••• 14% • 48% ▌▌▌▌▌
```

- **Left:** model and folder in a rainbow gradient, lightened so every color reads on black.
- **Middle:** a row of bullets that stretches to the terminal width. It is the session's context bar: lit bullets (larger `●`)
  show the share used (scaled so 100% = Claude Code's 80% compaction point), the rest are small grey `•`.
- **Right:** context % and the 7-day usage limit as 5 bars (one per workday), lit in color, empty in grey.
- **Colors** for both meters: green under 63%, yellow to 80%, orange to 94%, blinking red with 💀 at 95%+.

Needs Node and a terminal with 24-bit color.

## Install

```sh
git clone git@github.com:peterlaxalt/manzanita-statusline.git
cd manzanita-statusline && ./install.sh
```

This copies the script to `~/.claude/hooks/manzanita-statusline.js` and points `statusLine` in
`~/.claude/settings.json` at it (other settings are kept).
