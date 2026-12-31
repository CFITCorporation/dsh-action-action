import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { apply, buildActionContext } from '../lib/index.js';

function createHarness(config = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-action-action-apply-'));
  const handlers = new Map();
  const tools = new Map();
  const routes = new Map();
  const sections = [];
  const ctx = {
    logger: { warn() {} },
    on(name, fn) { handlers.set(name, fn); return () => handlers.delete(name); },
    effect(fn) { return fn(); },
    inject(services, cb) {
      if (services.includes('webServer')) {
        cb({
          effect: (fn) => fn(),
          webServer: { register: (route) => { routes.set(route.path, route); return () => {}; } },
        });
      }
      if (services.includes('tools')) {
        const service = { register: (definition) => { tools.set(definition.name, definition); return () => {}; } };
        cb({ effect: (fn) => fn(), tools: service });
      }
      if (services.includes('systemPrompt')) {
        cb({
          effect: (fn) => fn(),
          systemPrompt: { section: (section) => { sections.push(section); return () => {}; } },
        });
      }
    },
  };
  apply(ctx, { settingsFile: join(dir, 'settings.json'), ...config });
  return {
    dir, handlers, tools, routes, sections,
    dispose() { rmSync(dir, { recursive: true, force: true }); },
  };
}

function callRoute(route, { method = 'GET', url = route.path, body = null } = {}) {
  return new Promise((resolve) => {
    const listeners = {};
    const req = {
      method,
      url,
      on(event, fn) { listeners[event] = fn; return req; },
    };
    const res = {
      status: 0, text: '', raw: null, headers: {}, writableEnded: false,
      writeHead(status, headers) { this.status = status; this.headers = headers || {}; },
      end(value) {
        this.raw = value ?? null;
        this.text = typeof value === 'string' ? value : '';
        this.writableEnded = true;
        resolve(this);
      },
    };
    route.handler(req, res);
    if (body !== null) {
      queueMicrotask(() => {
        listeners.data?.(Buffer.from(JSON.stringify(body)));
        listeners.end?.();
      });
    }
  });
}

function userMessage(text, id = 'u1') {
  return { id, role: 'user', content: [{ type: 'text', text }], source: { kind: 'user' } };
}

function preStepArgs(agentId, signal = new AbortController().signal) {
  return { agent: { id: agentId }, signal };
}

test('注册五个路由、两个工具与协议节', () => {
  const h = createHarness();
  try {
    for (const path of [
      '/dsh-action-action/api/state',
      '/dsh-action-action/api/arm',
      '/dsh-action-action/api/disarm',
      '/dsh-action-action/api/settings',
      '/dsh-action-action/api/events',
    ]) assert.ok(h.routes.has(path), path);
    assert.ok(h.tools.has('list_actions'));
    assert.ok(h.tools.has('perform_action'));
    assert.equal(h.sections.length, 1);
    assert.equal(h.sections[0].name, 'action-action:protocol');
    assert.ok(h.sections[0].text.includes('<action'));
  } finally {
    h.dispose();
  }
});

test('素材路由能读出 webp 手图，挡住目录穿越', async () => {
  const h = createHarness();
  try {
    const route = h.routes.get('/dsh-action-action/assets');
    assert.equal(route.kind, 'prefix');
    const res = await callRoute(route, { url: '/dsh-action-action/assets/hand-pat.webp' });
    assert.equal(res.status, 200);
    assert.equal(res.headers['Content-Type'], 'image/webp');
    assert.ok(Buffer.isBuffer(res.raw) && res.raw.length > 1000);
    const open = await callRoute(route, { url: '/dsh-action-action/assets/hand-open.webp' });
    assert.equal(open.status, 200);
    const missing = await callRoute(route, { url: '/dsh-action-action/assets/nope.webp' });
    assert.equal(missing.status, 404);
    const escape = await callRoute(route, { url: '/dsh-action-action/assets/..%2Fpackage.json' });
    assert.ok(escape.status === 403 || escape.status === 404);
    const post = await callRoute(route, { method: 'POST', url: '/dsh-action-action/assets/hand-pat.webp' });
    assert.equal(post.status, 405);
  } finally {
    h.dispose();
  }
});

test('arm 后 pre-step 在她消息后插入 action 块并消费掉', async () => {
  const h = createHarness();
  try {
    const armRoute = h.routes.get('/dsh-action-action/api/arm');
    const stateRoute = h.routes.get('/dsh-action-action/api/state');
    const armed = await callRoute(armRoute, {
      method: 'POST',
      body: { sessionId: 's1', actionId: 'pat', speech: '乖' },
    });
    assert.equal(armed.status, 200);
    assert.equal(JSON.parse(armed.text).pending.actionId, 'pat');

    const before = JSON.parse((await callRoute(stateRoute, { url: '/dsh-action-action/api/state?sessionId=s1' })).text);
    assert.equal(before.pending.actionId, 'pat');
    assert.equal(before.actions.length, 15);
    assert.equal(before.palette, 'bluepink');

    const eventsRoute = h.routes.get('/dsh-action-action/api/events');
    const initialEvents = JSON.parse((await callRoute(eventsRoute, { url: '/dsh-action-action/api/events?sessionId=s1' })).text);
    assert.equal(initialEvents.cursor, 0);
    assert.deepEqual(initialEvents.events, []);

    const user = userMessage('今天好累');
    const decision = { kind: 'enter', messages: [user], startsRequestSeries: true };
    const preStep = h.handlers.get('agent/pre-step');
    const out = await preStep(preStepArgs('s1'), async () => decision);
    assert.equal(out.messages.length, 2);
    assert.equal(out.messages[0], user);
    assert.equal(out.messages[1].role, 'user');
    assert.equal(out.messages[1].source.kind, 'action-action');
    const text = out.messages[1].content[0].text;
    assert.match(text, /^<action from="她" to="你" name="摸摸头">/);
    assert.ok(text.includes('【话语】「乖」'));
    assert.equal(out.startsRequestSeries, true);
    assert.equal(out.kind, 'enter');

    const after = JSON.parse((await callRoute(stateRoute, { url: '/dsh-action-action/api/state?sessionId=s1' })).text);
    assert.equal(after.pending, null);
    assert.equal(after.last.actor, 'user');
    assert.equal(after.last.name, '摸摸头');

    const logged = JSON.parse((await callRoute(eventsRoute, { url: '/dsh-action-action/api/events?sessionId=s1&since=0' })).text);
    assert.equal(logged.cursor, 1);
    assert.equal(logged.events.length, 1);
    assert.equal(logged.events[0].sessionId, 's1');
    assert.equal(logged.events[0].actor, 'user');
    assert.equal(logged.events[0].actionId, 'pat');
    assert.equal(logged.events[0].name, '摸摸头');
    assert.equal(logged.events[0].speech, '乖');
    const otherSessionEvents = JSON.parse((await callRoute(eventsRoute, { url: '/dsh-action-action/api/events?sessionId=s2&since=0' })).text);
    assert.equal(otherSessionEvents.events.length, 0);
    const tailEvents = JSON.parse((await callRoute(eventsRoute, { url: '/dsh-action-action/api/events?sessionId=s1&since=1' })).text);
    assert.equal(tailEvents.events.length, 0);

    const again = await preStep(preStepArgs('s1'), async () => ({ kind: 'enter', messages: [user] }));
    assert.equal(again.messages.length, 1);
  } finally {
    h.dispose();
  }
});

test('没有武装时不改 decision', async () => {
  const h = createHarness();
  try {
    const decision = { kind: 'enter', messages: [userMessage('嗨')] };
    const out = await h.handlers.get('agent/pre-step')(preStepArgs('nobody'), async () => decision);
    assert.equal(out, decision);
  } finally {
    h.dispose();
  }
});

test('武装只影响同一会话', async () => {
  const h = createHarness();
  try {
    await callRoute(h.routes.get('/dsh-action-action/api/arm'), {
      method: 'POST', body: { sessionId: 's1', actionId: 'hug' },
    });
    const decision = { kind: 'enter', messages: [userMessage('嗨')] };
    const preStep = h.handlers.get('agent/pre-step');
    const other = await preStep(preStepArgs('s2'), async () => decision);
    assert.equal(other.messages.length, 1);
    const out = await preStep(preStepArgs('s1'), async () => decision);
    assert.equal(out.messages.length, 2);
    assert.ok(out.messages[1].content[0].text.includes('name="抱抱"'));
  } finally {
    h.dispose();
  }
});

test('abort 或没有她的消息时不注入，且保留武装', async () => {
  const h = createHarness();
  try {
    await callRoute(h.routes.get('/dsh-action-action/api/arm'), {
      method: 'POST', body: { sessionId: 's1', actionId: 'pat' },
    });
    const preStep = h.handlers.get('agent/pre-step');
    const decision = { kind: 'enter', messages: [userMessage('嗨')] };
    const aborted = new AbortController();
    aborted.abort();
    const outAborted = await preStep(preStepArgs('s1', aborted.signal), async () => decision);
    assert.equal(outAborted.messages.length, 1);

    const toolOnly = { id: 'r1', role: 'user', content: [{ type: 'text', text: '工具结果' }], source: { kind: 'tool' } };
    const outTool = await preStep(preStepArgs('s1'), async () => ({ kind: 'enter', messages: [toolOnly] }));
    assert.equal(outTool.messages.length, 1);

    const state = JSON.parse((await callRoute(h.routes.get('/dsh-action-action/api/state'), { url: '/dsh-action-action/api/state?sessionId=s1' })).text);
    assert.equal(state.pending.actionId, 'pat');
  } finally {
    h.dispose();
  }
});

test('未知动作被拒，disarm 能取消', async () => {
  const h = createHarness();
  try {
    const arm = h.routes.get('/dsh-action-action/api/arm');
    const bad = await callRoute(arm, { method: 'POST', body: { sessionId: 's1', actionId: 'nope' } });
    assert.equal(bad.status, 400);
    assert.equal(JSON.parse(bad.text).error, 'unknown_action');
    const ok = await callRoute(arm, { method: 'POST', body: { sessionId: 's1', actionId: 'pat' } });
    assert.equal(ok.status, 200);
    const disarm = await callRoute(h.routes.get('/dsh-action-action/api/disarm'), {
      method: 'POST', body: { sessionId: 's1' },
    });
    assert.equal(JSON.parse(disarm.text).pending, null);
    const state = JSON.parse((await callRoute(h.routes.get('/dsh-action-action/api/state'), { url: '/dsh-action-action/api/state?sessionId=s1' })).text);
    assert.equal(state.pending, null);
  } finally {
    h.dispose();
  }
});

test('设置端点可保存自定义动作并恢复默认', async () => {
  const h = createHarness();
  try {
    const settingsRoute = h.routes.get('/dsh-action-action/api/settings');
    const saved = await callRoute(settingsRoute, {
      method: 'POST',
      body: { actions: [{ id: 'pat', name: '踩一脚', description: '轻轻踩了{ta}一下', speech: '' }], palette: 'goldpink' },
    });
    const savedJson = JSON.parse(saved.text);
    assert.equal(savedJson.ok, true);
    assert.equal(savedJson.actions[0].name, '踩一脚');
    assert.equal(savedJson.palette, 'goldpink');
    const loaded = JSON.parse((await callRoute(settingsRoute)).text);
    assert.equal(loaded.actions.length, 1);
    assert.equal(loaded.actions[0].name, '踩一脚');
    assert.equal(loaded.palette, 'goldpink');
    const keptPalette = JSON.parse((await callRoute(settingsRoute, {
      method: 'POST',
      body: { actions: [{ id: 'pat', name: '摸摸头', description: '轻轻摸了摸{ta}的头', speech: '' }] },
    })).text);
    assert.equal(keptPalette.palette, 'goldpink');
    const badPalette = await callRoute(settingsRoute, {
      method: 'POST',
      body: { actions: [{ id: 'pat', name: '摸摸头', description: '轻轻摸了摸{ta}的头', speech: '' }], palette: 'nope' },
    });
    assert.equal(badPalette.status, 400);
    const reset = JSON.parse((await callRoute(settingsRoute, { method: 'POST', body: { action: 'reset' } })).text);
    assert.equal(reset.actions.length, 15);
    assert.equal(reset.actions[0].name, '摸摸头');
    assert.equal(reset.palette, 'bluepink');
  } finally {
    h.dispose();
  }
});

test('disabled 时 arm 被拒，不注册协议节', async () => {
  const h = createHarness({ enabled: false });
  try {
    assert.equal(h.sections.length, 0);
    const arm = await callRoute(h.routes.get('/dsh-action-action/api/arm'), {
      method: 'POST', body: { sessionId: 's1', actionId: 'pat' },
    });
    assert.equal(arm.status, 409);
    assert.equal(JSON.parse(arm.text).error, 'disabled');
  } finally {
    h.dispose();
  }
});

test('list_actions 读设置，perform_action 通过 deferContext 回敬动作', async () => {
  const h = createHarness();
  try {
    const listTool = h.tools.get('list_actions');
    const listed = await listTool.execute({}, {});
    assert.equal(listed.actions[0].id, 'pat');
    assert.ok(!listed.actions[0].description.includes('{ta}'));
    const rendered = listTool.output.render({}, listed)[0].text;
    assert.ok(rendered.includes('摸摸头'));
    assert.ok(rendered.includes('perform_action'));

    const performTool = h.tools.get('perform_action');
    const deferred = [];
    const value = await performTool.execute(
      { action: '摸摸头', speech: '不哭了' },
      { agent: { id: 's1' }, deferContext: (message) => deferred.push(message) },
    );
    assert.equal(value.ok, true);
    assert.equal(value.actionId, 'pat');
    assert.equal(value.custom, false);
    assert.equal(deferred.length, 1);
    const message = deferred[0];
    assert.equal(message.source.kind, 'action-action');
    assert.equal(message.source.meta.actor, 'assistant');
    const text = message.content[0].text;
    assert.match(text, /^<action from="你" to="她" name="摸摸头">/);
    assert.ok(text.includes('【描写】你轻轻摸了摸她的头'));
    assert.ok(text.includes('【话语】「不哭了」'));

    const eventRoute = h.routes.get('/dsh-action-action/api/events');
    const log = JSON.parse((await callRoute(eventRoute, { url: '/dsh-action-action/api/events?sessionId=s1&since=0' })).text);
    assert.equal(log.events.length, 1);
    assert.equal(log.events[0].actor, 'assistant');
    assert.equal(log.events[0].actionId, 'pat');
    assert.equal(log.events[0].speech, '不哭了');

    const custom = await performTool.execute({ action: '比了个心' }, { deferContext: () => {} });
    assert.equal(custom.custom, true);
    assert.ok(custom.block.includes('【动作】比了个心'));
    assert.ok(performTool.output.render({}, value)[0].text.includes('动作已发出：摸摸头'));
    const callView = performTool.presentCall({ action: '摸摸头' });
    assert.equal(callView.card, 'generic');
    assert.ok(callView.title.includes('摸摸头'));
  } finally {
    h.dispose();
  }
});

test('buildActionContext 产出带 meta 的消息', () => {
  const built = buildActionContext({
    preset: { id: 'pat', name: '摸摸头', description: '轻轻摸了摸{ta}的头' },
    actor: 'user',
    speech: '乖',
    note: '',
    at: '2026-12-30T00:00:00.000Z',
  });
  assert.equal(built.summary, '你的动作：摸摸头');
  assert.equal(built.meta.actor, 'user');
  assert.equal(built.meta.name, '摸摸头');
  assert.equal(built.meta.at, '2026-12-30T00:00:00.000Z');
  assert.equal(built.message.source.summary, built.summary);
  assert.equal(built.message.source.hash, built.hash);
  const text = built.message.content[0].text;
  assert.ok(text.includes('</action>'));
  assert.ok(text.trimEnd().endsWith('）'));
  assert.ok(text.includes('perform_action'));
  const assistant = buildActionContext({
    preset: { id: 'pat', name: '摸摸头', description: '轻轻摸了摸{ta}的头' },
    actor: 'assistant',
    at: '2026-12-30T00:00:00.000Z',
  });
  assert.ok(!assistant.message.content[0].text.includes('perform_action'));
});
