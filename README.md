# Manzanita status line

A rainbow terminal footer for Claude Code and Codex CLI.

```
opus 5.5 • pie ●●●●••••••••••••••• 14% • 48% ▌▌▌▌▌
```

- The model and folder sit on the left. Claude Code also shows the active task when available.
- The context meter uses large `●` for used space and small gray `•` for the rest. Claude Code fills the available width and scales to its 80% compaction point. Codex uses a compact eight-dot meter and the percentage reported by the current thread, starting at 0% until usage is available. The footer stays on one row and puts spare columns before the weekly meter. As the pane narrows, Codex can clip the label and context meter to keep weekly usage visible.
- The five-bar meter shows the share of the weekly allowance used when the client reports it.
- Meters are green below 63%, yellow up to 80%, orange up to 94%, and red with 💀 from 95%. Claude Code also blinks red.

## Install

Requires Node.js and a terminal with 24-bit color.

```sh
git clone git@github.com:peterlaxalt/manzanita-statusline.git
cd manzanita-statusline
./install.sh
```

The installer sets up the Claude Code hook and registers the Codex provider if `codex` is on your PATH. To target one client, run `./install.sh claude` or `./install.sh codex`.

For Codex, use a CLI with [custom statusline providers](https://github.com/openai/codex/blob/rust-v0.178.0/codex-rs/skills/src/assets/samples/create-statusline/SKILL.md) (verified with 0.178.0). Start a new Codex session, open `/statusline`, choose **Choose a status line provider**, and select **Manzanita**. Codex saves the selection. The installer uses `CODEX_HOME` when set.
