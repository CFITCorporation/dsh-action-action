// dsh-action-action 宿主插件。
// 落点：agent/pre-step 瀑布，把她「选好的动作」做成一条 source.kind = action-action 的 UserMessage
// 插在她本条消息后面；模型侧用 perform_action 工具回敬动作，经 exec.deferContext 落进对话。
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ACTION_REMINDER, PROTOCOL_SECTION } from './defaults.js';
import { createSettingsStore, defaultSettingsFile } from './settings-store.js';
import { describeAction, renderAction } from './render.js';
import { createActionMessage } from './message.js';
import { createPendingStore } from './pending.js';

const BASE = '/dsh-action-action';
const STATE_PATH = `${BASE}/api/state`;
const ARM_PATH = `${BASE}/api/arm`;
const DISARM_PATH = `${BASE}/api/disarm`;
const SETTINGS_PATH = `${BASE}/api/settings`;
const EVENTS_PATH = `${BASE}/api/events`;
const ASSETS_PATH = `${BASE}/assets`;
const ASSETS_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'assets');
const ASSET_TYPES = { '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };
const MAX_BODY = 128 * 1024;
const MAX_ARM_BODY = 16 * 1024;
const MAX_EVENTS = 60;

let lastAction = null;

export function buildActionContext({ preset, actor = 'user', actionId, speech = '', note = '', at = new Date().toISOString(), pronouns }) {
  const info = describeAction(preset, actor, pronouns);
  const actionBlock = renderAction({ preset, actor, speech, note, pronouns });
  const block = actor === 'user' ? `${actionBlock}\n${ACTION_REMINDER}` : actionBlock;
  const hash = hashText(block);
  const isAssistant = actor === 'assistant';
  const summary = isAssistant ? `模型动作：${info.name}` : `你的动作：${info.name}`;
  const meta = {
    actor: isAssistant ? 'assistant' : 'user',
    actionId: String(actionId ?? preset?.id ?? ''),
    name: info.name,
    detail: info.detail,
    speech: String(speech ?? ''),
    note: String(note ?? ''),
    at,
    summary,
  };
  return { block, hash, summary, meta, message: createActionMessage(block, hash, meta) };
}

export function apply(ctx, config = {}) {
  const cfg = normalizeConfig(config);
  const settings = createSettingsStore(cfg.settingsFile);
  const pending = createPendingStore(cfg.pendingTtlMs);
  const eventLog = [];
  let eventSeq = 0;
  const recordEvent = (event) => {
    eventSeq += 1;
    eventLog.push({ seq: eventSeq, at: new Date().toISOString(), ...event });
    while (eventLog.length > MAX_EVENTS) eventLog.shift();
    return eventSeq;
  };
  const eventsHandler = (req, res) => eventsHandlerImpl(req, res, eventLog, () => eventSeq);

  if (typeof ctx.on === 'function') {
    ctx.on('agent/pre-step', async (payload, next) => {
      const decision = await next();
      try {
        if (!cfg.enabled) return decision;
        if (decision?.kind !== 'enter' || payload?.signal?.aborted) return decision;
        const messages = decision.messages ?? [];
        const userIndexes = [];
        messages.forEach((message, index) => {
          if (message?.role === 'user' && message?.source?.kind === 'user') userIndexes.push(index);
        });
        if (userIndexes.length === 0) return decision;

        const sessionId = String(payload?.agent?.id ?? payload?.agent?.session?.id ?? '');
        if (!sessionId) return decision;
        const armed = pending.peek(sessionId);
        if (!armed) return decision;

        const current = settings.load();
        const preset = current.actions.find((action) => action.id === armed.actionId);
        if (!preset) {
          pending.clear(sessionId);
          return decision;
        }

        const built = buildActionContext({
          preset,
          actor: 'user',
          actionId: preset.id,
          speech: armed.speech,
          note: armed.note,
          pronouns: current.pronouns,
        });
        const nextMessages = messages.slice();
        nextMessages.splice(userIndexes[userIndexes.length - 1] + 1, 0, built.message);
        pending.take(sessionId);
        lastAction = {
          at: new Date().toISOString(),
          sessionId,
          actor: 'user',
          actionId: preset.id,
          name: built.meta.name,
          speech: armed.speech,
          chars: built.block.length,
          source: 'injected',
        };
        recordEvent({
          sessionId,
          actor: 'user',
          actionId: preset.id,
          name: built.meta.name,
          detail: built.meta.detail,
          speech: armed.speech,
          source: 'injected',
        });
        return { ...decision, messages: nextMessages };
      } catch (error) {
        try { ctx.logger?.warn?.(`dsh-action-action: pre-step failed: ${String(error)}`); } catch { /* logger 不可用也不阻断 */ }
        return decision;
      }
    });
  }

  if (cfg.enabled) {
    try {
      if (typeof ctx.inject === 'function') {
        ctx.inject(['systemPrompt'], (scoped) => {
          if (!scoped?.systemPrompt || typeof scoped.systemPrompt.section !== 'function') return;
          const register = () => scoped.systemPrompt.section({
            name: 'action-action:protocol',
            order: 2950,
            text: PROTOCOL_SECTION,
            interpolate: false,
          });
          if (typeof scoped.effect === 'function') scoped.effect(register, 'dsh-action-action: prompt section');
          else register();
        });
      }
    } catch (error) {
      try { ctx.logger?.warn?.(`dsh-action-action: prompt section failed: ${String(error)}`); } catch { /* 忽略 */ }
    }
  }

  if (typeof ctx.inject === 'function') {
    ctx.inject(['webServer'], (web) => {
      if (!web?.webServer || typeof web.webServer.register !== 'function') return;
      const routes = [
        { path: STATE_PATH, handler: (req, res) => stateHandler(req, res, cfg, pending, settings), label: 'dsh-action-action: state endpoint' },
        { path: ARM_PATH, handler: (req, res) => armHandler(req, res, cfg, pending, settings), label: 'dsh-action-action: arm endpoint' },
        { path: DISARM_PATH, handler: (req, res) => disarmHandler(req, res, pending), label: 'dsh-action-action: disarm endpoint' },
        { path: SETTINGS_PATH, handler: (req, res) => settingsHandler(req, res, settings), label: 'dsh-action-action: settings endpoint' },
        { path: EVENTS_PATH, handler: eventsHandler, label: 'dsh-action-action: events endpoint' },
        { kind: 'prefix', path: ASSETS_PATH, handler: (req, res) => serveAsset(req, res, ASSETS_DIR), label: 'dsh-action-action: assets' },
      ];
      for (const route of routes) {
        const register = () => web.webServer.register({ kind: route.kind || 'exact', path: route.path, handler: route.handler });
        try {
          if (typeof web.effect === 'function') web.effect(register, route.label);
          else register();
        } catch (error) {
          if (!String(error?.message ?? error).includes('duplicate exact route')) throw error;
        }
      }
    });

    ctx.inject(['tools'], (tools) => {
      if (!tools?.tools || typeof tools.tools.register !== 'function') return;
      const register = (definition, label) => {
        try {
          tools.effect(() => tools.tools.register(definition), label);
        } catch (error) {
          try { ctx.logger?.warn?.(`dsh-action-action: ${label} failed: ${String(error)}`); } catch { /* 忽略 */ }
        }
      };
      register(createListActionsTool(settings), 'dsh-action-action: list_actions tool');
      register(createPerformActionTool(settings, recordEvent), 'dsh-action-action: perform_action tool');
    });
  }
}

export function normalizeConfig(config = {}) {
  return {
    enabled: config.enabled !== false,
    settingsFile: typeof config.settingsFile === 'string' && config.settingsFile
      ? config.settingsFile
      : defaultSettingsFile(),
    pendingTtlMs: clampInt(config.pendingTtlMs, 30 * 60 * 1000, 1000, 24 * 3600 * 1000),
  };
}

function createListActionsTool(settings) {
  return toolDefinition({
    name: 'list_actions',
    description:
      '列出 dsh-action-action 里可用的动作预设（id、名字、动作描写、默认话语）。'
      + '当用户用 <action> 块对你做了动作、你想回敬或主动做一个动作时，先调用它看看有哪些动作，再用 perform_action 执行。',
    properties: {},
    execute: async () => {
      const current = settings.load();
      const you = current.pronouns?.you ?? '你';
      const actions = current.actions.map((action) => ({
        id: action.id,
        name: action.name,
        description: String(action.description ?? '').split('{ta}').join(you),
        speech: action.speech ?? '',
      }));
      return { actions };
    },
    render: (value) => {
      const list = Array.isArray(value?.actions) ? value.actions : [];
      const lines = [`可用动作（${list.length} 个，action 可以传 id 或名字）：`];
      for (const action of list) {
        lines.push(`- ${action.id}｜${action.name}｜${action.description}${action.speech ? `｜默认话语：${action.speech}` : ''}`);
      }
      lines.push('执行用 perform_action；预设里没有的名字也可以，会当作自定义动作。');
      return lines.join('\n');
    },
  });
}

function createPerformActionTool(settings, recordEvent) {
  return toolDefinition({
    name: 'perform_action',
    description:
      '对用户做一个动作，用来回应她在 <action from="她" to="你"> 块里对你做的互动，也可以主动逗她或撒娇。'
      + '动作会以 <action from="你" to="她"> 块显示给她，并记在你这一轮之后。'
      + '先用 list_actions 查看可用动作；action 传 id 或名字，预设里没有的名字也可以。'
      + '气氛到了、她做了动作、或你确实想回应时再用，不要每次对话都调用。',
    properties: {
      action: { type: 'string', description: '动作 id 或名字，例如 pat 或 摸摸头；预设之外的文字会当自定义动作' },
      speech: { type: 'string', description: '做这个动作时顺口说的一句话，可选' },
      note: { type: 'string', description: '补充说明，可选' },
    },
    required: ['action'],
    execute: async (args, exec) => {
      const current = settings.load();
      const actions = current.actions;
      const raw = String(args?.action ?? '').trim();
      if (!raw) throw new Error('action 不能为空：先用 list_actions 看看有哪些动作');
      const preset = actions.find((item) => item.id === raw) ?? actions.find((item) => item.name === raw);
      const name = preset ? preset.name : raw.replace(/\s+/g, ' ').slice(0, 24);
      const speech = typeof args?.speech === 'string' ? args.speech.trim().slice(0, 200) : '';
      const note = typeof args?.note === 'string' ? args.note.trim().slice(0, 300) : '';
      const effective = preset ?? { id: '', name, description: `对{ta}做了「${name}」` };
      const built = buildActionContext({ preset: effective, actor: 'assistant', actionId: preset?.id ?? '', speech, note, pronouns: current.pronouns });
      if (typeof exec?.deferContext === 'function') exec.deferContext(built.message);
      const sessionId = String(exec?.agent?.id ?? exec?.agent?.session?.id ?? '');
      lastAction = {
        at: new Date().toISOString(),
        sessionId,
        actor: 'assistant',
        actionId: preset?.id ?? '',
        name: built.meta.name,
        speech,
        chars: built.block.length,
        source: 'tool',
      };
      if (typeof recordEvent === 'function') {
        recordEvent({
          sessionId,
          actor: 'assistant',
          actionId: preset?.id ?? '',
          name: built.meta.name,
          detail: built.meta.detail,
          speech,
          source: 'tool',
        });
      }
      return {
        ok: true,
        action: built.meta.name,
        actionId: preset?.id ?? null,
        custom: !preset,
        speech,
        note,
        block: built.block,
      };
    },
    render: (value) => {
      const lines = [`动作已发出：${value?.action ?? ''}`];
      if (value?.speech) lines.push(`话语：「${value.speech}」`);
      if (value?.note) lines.push(`备注：${value.note}`);
      return lines.join('\n');
    },
    presentCall: (args) => ({
      card: 'generic',
      title: `动作回应：${String(args?.action ?? '') || '动作'}`,
      kind: 'other',
    }),
  });
}

function toolDefinition({ name, description, properties, required, execute, render, presentCall }) {
  const definition = {
    name,
    description,
    parameters: {
      type: 'object',
      properties,
      required: required || [],
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object' },
      render: (args, value) => [{ type: 'text', text: render(value) }],
    },
    async execute(args, exec) {
      return execute(args, exec);
    },
  };
  if (typeof presentCall === 'function') definition.presentCall = presentCall;
  return definition;
}

function stateHandler(req, res, cfg, pending, settings) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendJson(res, 405, { ok: false, error: 'method_not_allowed' });
    return;
  }
  const url = new URL(req.url || '/', 'http://localhost');
  const sessionId = url.searchParams.get('sessionId') ?? '';
  const current = settings.load();
  sendJson(res, 200, {
    ok: true,
    enabled: cfg.enabled,
    sessionId,
    pending: sessionId ? pending.peek(sessionId) : null,
    actions: current.actions,
    palette: current.palette,
    pronouns: current.pronouns,
    last: lastAction,
  });
}

function serveAsset(req, res, root) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405);
    res.end();
    return;
  }
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname);
  } catch {
    res.writeHead(400);
    res.end();
    return;
  }
  if (!pathname.startsWith(`${ASSETS_PATH}/`)) {
    res.writeHead(404);
    res.end('not found');
    return;
  }
  const target = resolve(root, pathname.slice(ASSETS_PATH.length + 1));
  if (target !== root && !target.startsWith(root + sep)) {
    res.writeHead(403);
    res.end('forbidden');
    return;
  }
  try {
    if (!existsSync(target) || !statSync(target).isFile()) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    const body = readFileSync(target);
    res.writeHead(200, {
      'Content-Type': ASSET_TYPES[extname(target).toLowerCase()] || 'application/octet-stream',
      'Content-Length': body.length,
      'Cache-Control': 'no-cache',
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
}

function eventsHandlerImpl(req, res, eventLog, cursorOf) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendJson(res, 405, { ok: false, error: 'method_not_allowed' });
    return;
  }
  const url = new URL(req.url || '/', 'http://localhost');
  const sessionId = url.searchParams.get('sessionId') ?? '';
  const sinceRaw = url.searchParams.get('since');
  const cursor = cursorOf();
  if (sinceRaw === null) {
    sendJson(res, 200, { ok: true, cursor, events: [] });
    return;
  }
  const since = Number(sinceRaw);
  if (!Number.isFinite(since)) {
    sendJson(res, 400, { ok: false, error: 'bad_since' });
    return;
  }
  const events = eventLog.filter((event) => event.seq > since && (!sessionId || event.sessionId === sessionId));
  sendJson(res, 200, { ok: true, cursor, events });
}

function armHandler(req, res, cfg, pending, settings) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'method_not_allowed' });
    return;
  }
  readJson(req, res, MAX_ARM_BODY, (payload) => {
    if (!cfg.enabled) {
      sendJson(res, 409, { ok: false, error: 'disabled' });
      return;
    }
    const sessionId = typeof payload?.sessionId === 'string' ? payload.sessionId.trim() : '';
    if (!sessionId) {
      sendJson(res, 400, { ok: false, error: 'missing_session' });
      return;
    }
    const actionId = typeof payload?.actionId === 'string' ? payload.actionId.trim() : '';
    const preset = settings.load().actions.find((action) => action.id === actionId);
    if (!preset) {
      sendJson(res, 400, { ok: false, error: 'unknown_action' });
      return;
    }
    const entry = pending.arm(sessionId, {
      actionId,
      speech: typeof payload?.speech === 'string' ? payload.speech.trim().slice(0, 200) : '',
      note: typeof payload?.note === 'string' ? payload.note.trim().slice(0, 300) : '',
    });
    sendJson(res, 200, { ok: true, pending: entry });
  });
}

function disarmHandler(req, res, pending) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'method_not_allowed' });
    return;
  }
  readJson(req, res, 4096, (payload) => {
    const sessionId = typeof payload?.sessionId === 'string' ? payload.sessionId.trim() : '';
    if (sessionId) pending.clear(sessionId);
    sendJson(res, 200, { ok: true, pending: null });
  });
}

function settingsHandler(req, res, settings) {
  if (req.method === 'GET' || req.method === 'HEAD') {
    sendJson(res, 200, { ...settings.load(), file: settings.file });
    return;
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'method_not_allowed' });
    return;
  }
  readJson(req, res, MAX_BODY, (payload) => {
    try {
      const saved = payload?.action === 'reset' ? settings.reset() : settings.save(payload);
      sendJson(res, 200, { ok: true, ...saved, file: settings.file });
    } catch (error) {
      sendJson(res, 400, {
        ok: false,
        error: 'bad_settings',
        errors: Array.isArray(error?.errors) ? error.errors : undefined,
        detail: String(error?.message ?? error),
      });
    }
  });
}

function readJson(req, res, limit, done) {
  let body = '';
  let tooLarge = false;
  req.on('data', (chunk) => {
    if (tooLarge) return;
    body += chunk;
    if (body.length > limit) {
      tooLarge = true;
      body = '';
      sendJson(res, 413, { ok: false, error: 'body_too_large' });
    }
  });
  req.on('end', () => {
    if (tooLarge) return;
    let payload;
    try {
      payload = JSON.parse(body || '{}');
    } catch {
      sendJson(res, 400, { ok: false, error: 'bad_json' });
      return;
    }
    try {
      done(payload);
    } catch (error) {
      sendJson(res, 500, { ok: false, error: 'server_error', detail: String(error?.message ?? error) });
    }
  });
  req.on('error', () => {
    if (!tooLarge) sendJson(res, 400, { ok: false, error: 'read_error' });
  });
}

function sendJson(res, status, body) {
  if (res.writableEnded) return;
  const text = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(text);
}

function hashText(text) {
  return createHash('sha256').update(String(text)).digest('hex').slice(0, 16);
}

function clampInt(value, fallback, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}
