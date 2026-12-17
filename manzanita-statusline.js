#!/usr/bin/env node
// Claude Code Statusline - GSD Edition
// Shows: model | current task | directory | context usage

const fs = require('fs');
const path = require('path');
const os = require('os');
const contextMeter = require('./manzanita-context-meter');

const ansiColor = hex => {
  const rgb = hex.slice(1).match(/../g).map(part => parseInt(part, 16));
  return `\x1b[38;2;${rgb.join(';')}m`;
};

// Read JSON from stdin
// 5 dots: ● full, ◐ half, ○ empty
const dots = pct => { const v = Math.max(0, Math.min(5, pct * 5 / 100)); const full = Math.floor(v); const half = v - full >= 0.5 ? 1 : 0;
  return '●'.repeat(full) + '◐'.repeat(half) + '○'.repeat(5 - full - half); };
// Percent + dots, colored by fill: green <63, yellow <81, orange <95, blinking red 💀 at 95+
const color = pct => pct < 63 ? '32' : pct < 81 ? '33' : pct < 95 ? '38;5;208' : '5;31';
const meter = pct => {
  const c = color(pct);
  // Bullet style (saved, switch back by using this line instead):
  // return `\x1b[${c}m${pct >= 95 ? '💀 ' : ''}${pct}% ${dots(pct)}\x1b[0m`;
  // Bar style: 5 bars, active in the meter color, inactive grey
  const on = Math.max(0, Math.min(5, Math.round(pct * 5 / 100)));
  return `\x1b[${c}m${pct >= 95 ? '💀 ' : ''}${pct}% \x1b[1m${'▌'.repeat(on)}\x1b[0m\x1b[1;38;5;240m${'▌'.repeat(5 - on)}\x1b[0m`;
};
let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => input += chunk);
process.stdin.on('end', () => {
  try {
    const data = JSON.parse(input);
    const model = (data.model?.display_name || 'Claude').toLowerCase();
    const dir = data.workspace?.current_dir || process.cwd();
    const session = data.session_id || '';
    const remaining = data.context_window?.remaining_percentage;

    // Context window display (shows USED percentage scaled to 80% limit)
    // Claude Code enforces an 80% context limit, so we scale to show 100% at that point
    let ctx = '';
    let ctxPct = 0;
    if (remaining != null) {
      const rem = Math.round(remaining);
      const rawUsed = Math.max(0, Math.min(100, 100 - rem));
      // Scale: 80% real usage = 100% displayed
      const used = Math.min(100, Math.round((rawUsed / 80) * 100));

      // Write context metrics to bridge file for the context-monitor PostToolUse hook.
      // The monitor reads this file to inject agent-facing warnings when context is low.
      if (session) {
        try {
          const bridgePath = path.join(os.tmpdir(), `claude-ctx-${session}.json`);
          const bridgeData = JSON.stringify({
            session_id: session,
            remaining_percentage: remaining,
            used_pct: used,
            timestamp: Math.floor(Date.now() / 1000)
          });
          fs.writeFileSync(bridgePath, bridgeData);
        } catch (e) {
          // Silent fail -- bridge is best-effort, don't break statusline
        }
      }


      ctxPct = used;
    } else {
      // No usage yet (fresh session / after /clear): show the empty bar instead of hiding it
      ctxPct = 0;
    }

    // Current task from todos
    let task = '';
    const homeDir = os.homedir();
    const todosDir = path.join(homeDir, '.claude', 'todos');
    if (session && fs.existsSync(todosDir)) {
      try {
        const files = fs.readdirSync(todosDir)
          .filter(f => f.startsWith(session) && f.includes('-agent-') && f.endsWith('.json'))
          .map(f => ({ name: f, mtime: fs.statSync(path.join(todosDir, f)).mtime }))
          .sort((a, b) => b.mtime - a.mtime);

        if (files.length > 0) {
          try {
            const todos = JSON.parse(fs.readFileSync(path.join(todosDir, files[0].name), 'utf8'));
            const inProgress = todos.find(t => t.status === 'in_progress');
            if (inProgress) task = inProgress.activeForm || '';
          } catch (e) {}
        }
      } catch (e) {
        // Silently fail on file system errors - don't break statusline
      }
    }

    // GSD update available?
    let gsdUpdate = '';
    const cacheFile = path.join(homeDir, '.claude', 'cache', 'gsd-update-check.json');
    if (fs.existsSync(cacheFile)) {
      try {
        const cache = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
        if (cache.update_available) {
          gsdUpdate = '\x1b[33m⬆ /gsd:update\x1b[0m • ';
        }
      } catch (e) {}
    }

    // Cute emoji, fixed for the whole session (hash of session_id)
    const EMOJI = ['🐱','🐶','🐰','🦊','🐼','🐨','🐸','🐥','🦄','🐙','🐝','🐢','🦔','🐧','🌸','🍓','🍡','🧁','🌈','⭐'];
    let h = 0; for (const c of session) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const emoji = EMOJI[h % EMOJI.length] + ' ';

    // 7-day usage window, purple bar after the context bar
    let week = '';
    const wk = data.rate_limits?.seven_day?.used_percentage;
    if (typeof wk === 'number') {
      const p = Math.max(0, Math.min(100, Math.round(wk)));
      week = ` \x1b[38;5;240m•\x1b[0m ${meter(p)}`;
    }
    ctx += week;

    // Output
    const base = path.basename(dir);
    const dirname = base === 'weee-umami' ? 'umami' : base;
    // Rainbow gradient across "model • [task •] dir", spread over its whole length (task stays bold)
    const parts = task ? [[model + ' • ', 0], [task, 1], [' • ' + dirname, 0]] : [[model + ' • ' + dirname, 0]];
    const chars = parts.flatMap(([t, b]) => [...t].map(c => [c, b]));
    const hsv = h => { const f = n => { const k = (n + h / 60) % 6; return Math.round(255 * (1 - Math.max(0, Math.min(k, 4 - k, 1)))); }; return [f(5), f(3), f(1)]; };
    const rainbow = chars.map(([c, b], i) => {
      // red → magenta, then lift dark hues (blue/purple) toward white until readable on black
      let [r, g, bl] = hsv(300 * i / Math.max(1, chars.length - 1));
      const lum = (0.2126 * r + 0.7152 * g + 0.0722 * bl) / 255;
      const t = Math.max(0, (0.55 - lum) / (1 - lum));
      [r, g, bl] = [r, g, bl].map(v => Math.round(v + (255 - v) * t));
      return `\x1b[${b ? '1;' : ''}38;2;${r};${g};${bl}m${c}`;
    }).join('') + '\x1b[0m';
    // Left: rainbow label. Right: meters, pushed to the edge using the width Claude Code passes in $COLUMNS
    const left = `${gsdUpdate}${rainbow}`;
    // Context: number only on the right; the bullet run between label and meters IS its bar
    const context = contextMeter(ctxPct, 0);
    const right = `${ansiColor(context.color)}${context.pct}%\x1b[0m` + ctx;
    const vis = t => [...t.replace(/\x1b\[[0-9;]*m/g, '')].reduce((n, c) => n + (/\p{Extended_Pictographic}/u.test(c) ? 2 : 1), 0);
    const cols = parseInt(process.env.COLUMNS, 10);
    const gap = cols > 0 ? cols - vis(left) - vis(right) - 4 : 0; // Claude Code indents the line and clips 4 cols short of $COLUMNS
    // Fill the available gap with the staged context dots, with one space on each side.
    const nb = Math.max(0, gap - 2);
    const dots = contextMeter(ctxPct, nb).dots
      .map(dot => ansiColor(dot.color) + dot.value).join('');
    const fill = ` ${dots}\x1b[0m `;
    process.stdout.write(`${left}${fill}${right}`);
  } catch (e) {
    // Silent fail - don't break statusline on parse errors
  }
});
