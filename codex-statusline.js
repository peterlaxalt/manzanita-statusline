// Manzanita's Codex footer, served over newline-delimited MCP on stdio.
const path = require('node:path');
const readline = require('node:readline');
const contextMeter = require('./manzanita-context-meter');

const uri = 'ui://manzanita-statusline/footer';
const tool = {
  name: 'statusline',
  title: 'Manzanita',
  description: 'Show this thread’s model, folder, context and weekly usage.',
  inputSchema: { type: 'object', properties: {} },
  _meta: { 'openai/ui': { entrypoints: [{ type: 'statusline', resourceUri: uri }] } },
};

const text = (value, color) => ({
  type: 'text',
  props: { color, preserveWhitespace: true },
  children: [value],
});
const rainbow = ['#ff7777', '#ffad66', '#e5db61', '#70df9b', '#71d7ec', '#9caaff', '#d69dff'];
const gray = '#767676';

function weeklyMeter(value) {
  if (!Number.isFinite(value)) return [];
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const color = pct < 63 ? 'green' : pct < 81 ? 'yellow' : pct < 95 ? '#ff8700' : 'red';
  const lit = Math.round(5 * pct / 100);
  // Nonbreaking spaces keep the weekly bars and percentage together.
  const span = (value, color) => ({ type: 'text', props: { color }, children: [value] });
  return [{
    type: 'text',
    children: [
      span('▌'.repeat(lit), color),
      span('▌'.repeat(5 - lit), gray),
      span(`\u00a0${pct >= 95 ? '💀\u00a0' : ''}${pct}%`, color),
    ],
  }];
}

function render(state) {
  const thread = state?.thread;
  const model = (thread?.model?.display_name || 'Codex').toLowerCase();
  const folder = path.basename(thread?.workspace?.cwd || '') || '/';
  const label = [...`${model} • ${folder === 'weee-umami' ? 'umami' : folder}`];
  const segments = rainbow.map((color, index) => {
    const start = Math.round(index * label.length / rainbow.length);
    const end = Math.round((index + 1) * label.length / rainbow.length);
    return text(label.slice(start, end).join(''), color);
  });

  const context = contextMeter(thread?.usage?.context?.used_percentage, 10);
  const limits = state?.account?.rate_limits ?? [];
  const codexLimit = limits.find(limit => limit.limit_id === 'codex') ?? limits[0];
  const weekly = [codexLimit?.primary_limit, codexLimit?.secondary_limit]
    .find(window => window?.window_minutes === 7 * 24 * 60);

  return {
    type: 'row',
    props: { gap: 1, wrap: 'nowrap' },
    children: [
      { type: 'text', props: { preserveWhitespace: true, maxLines: 1 }, children: segments },
      {
        type: 'text',
        props: { preserveWhitespace: true, maxLines: 1 },
        children: [
          ...context.dots.map(dot => text(dot.value, dot.color)),
          text(` ${context.pct}%`, context.color),
        ],
      },
      { type: 'spacer' },
      ...weeklyMeter(weekly?.used_percent),
    ],
  };
}

function respond(method, params) {
  switch (method) {
    case 'initialize':
      return {
        protocolVersion: '2025-06-18',
        capabilities: { tools: {}, resources: {} },
        serverInfo: { name: 'manzanita-statusline', version: '1.0' },
      };
    case 'ping':
      return {};
    case 'tools/list':
      return { tools: [tool] };
    case 'tools/call':
      if (params.name !== tool.name) break;
      return { content: [{ type: 'text', text: uri }] };
    case 'resources/list':
      return { resources: [{ uri, name: 'Manzanita footer', mimeType: 'application/json' }] };
    case 'resources/templates/list':
      return { resourceTemplates: [] };
    case 'resources/read':
      if (params.uri !== uri) break;
      return { contents: [{
        uri,
        mimeType: 'application/json',
        text: JSON.stringify(render(params._meta?.['com.openai/codex-statusline-state'])),
      }] };
    default:
      throw { code: -32601, message: 'Method not found' };
  }
  throw { code: -32602, message: 'Invalid parameters' };
}

readline.createInterface({ input: process.stdin }).on('line', line => {
  const reply = { jsonrpc: '2.0', id: null };
  try {
    const request = JSON.parse(line);
    if (typeof request?.method !== 'string') {
      reply.error = { code: -32600, message: 'Invalid request' };
    } else {
      if (!Object.hasOwn(request, 'id')) return;
      reply.id = request.id;
      reply.result = respond(request.method, request.params ?? {});
    }
  } catch (error) {
    reply.error = error instanceof SyntaxError
      ? { code: -32700, message: 'Parse error' }
      : { code: error.code ?? -32602, message: error.code ? error.message : 'Invalid parameters' };
  }
  process.stdout.write(JSON.stringify(reply) + '\n');
});
