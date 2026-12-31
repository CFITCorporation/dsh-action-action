import test from 'node:test';
import assert from 'node:assert/strict';

function loadClient() {
  let definition = null;
  const previous = globalThis.window;
  globalThis.window = {
    __ModuleLoader__: { load(value) { definition = value; } },
    setInterval, clearInterval,
  };
  return import(`../lib/client.js?t=${Date.now()}`).then(() => {
    globalThis.window = previous;
    return definition;
  });
}

function fakeReact() {
  return {
    createElement: (type, props, ...children) => ({ type, props: { ...(props ?? {}), children } }),
    useState: (initial) => [typeof initial === 'function' ? initial() : initial, () => {}],
    useEffect: () => {},
    useRef: (initial) => ({ current: initial }),
    useSyncExternalStore: (subscribe, get) => get(),
  };
}

function fakeDocument() {
  const created = [];
  return {
    created,
    head: { appendChild(el) { created.push(el); } },
    createElement: () => ({ setAttribute() {}, remove() {}, textContent: '' }),
  };
}

function fakeCtx() {
  const slots = [];
  const events = [];
  const injected = [];
  return {
    slots,
    events,
    injected,
    ctx: {
      effect: (fn) => fn(),
      slots: {
        inject(name, callback) { callback(); },
        register(options, component) { slots.push({ options, component }); return () => {}; },
      },
      inject(services, callback) {
        injected.push(services);
        if (services.includes('uiConversation')) {
          callback({ uiConversation: { events: { register(definition) { events.push(definition); } } } });
        }
      },
    },
  };
}

test('客户端模块把动作按钮挂到输入框工具行，浮窗挂到输入区 overlay', async () => {
  const definition = await loadClient();
  assert.equal(definition?.id, 'dsh-action-action');
  assert.equal(typeof definition.factory, 'function');
  const plugin = definition.factory((name) => {
    if (name === 'react') return fakeReact();
    throw new Error(`unexpected require: ${name}`);
  });
  assert.equal(typeof plugin.apply, 'function');

  const previousDocument = globalThis.document;
  const document = fakeDocument();
  globalThis.document = document;
  const { ctx, slots, events, injected } = fakeCtx();
  try {
    plugin.apply(ctx);
  } finally {
    globalThis.document = previousDocument;
  }

  const byName = (name) => slots.find((item) => item.options.name === name);
  assert.equal(byName('conversation.input.left')?.options.id, 'action-action');
  assert.equal(byName('conversation.input.overlay')?.options.id, 'action-action');
  assert.equal(byName('settings.section')?.options.label, '动作互动');
  assert.equal(byName('conversation.chat.node')?.options.key, 'action-action');
  assert.equal(byName('conversation.composer.dock'), undefined);
  assert.equal(slots.length, 4);
  assert.equal(document.created.length, 1);
  assert.ok(document.created[0].textContent.includes('.action-picker'));
  assert.ok(document.created[0].textContent.includes('.action-trigger'));
  assert.ok(injected.some((list) => list.includes('uiConversation')));
  assert.equal(events.length, 1);

  const leftElement = byName('conversation.input.left').component({ sessionId: 's1' });
  const trigger = leftElement.type(leftElement.props);
  assert.equal(trigger.type, 'button');
  assert.ok(trigger.props.className.includes('action-trigger'));
  trigger.props.onClick({ preventDefault() {}, stopPropagation() {} });
  const triggerAfter = leftElement.type(leftElement.props);
  assert.ok(triggerAfter.props.className.includes('active'));

  const overlayElement = byName('conversation.input.overlay').component({ sessionId: 's1' });
  assert.equal(overlayElement.type.name, 'ActionPicker');
  assert.equal(overlayElement.props.sessionId, 's1');
  assert.equal(overlayElement.props.store, leftElement.props.store);

  const action = events[0];
  assert.equal(action.kind, 'action-action');
  assert.equal(action.target, 'chat');
  const message = {
    id: 'm1',
    role: 'user',
    content: [{ type: 'text', text: '<action from="她" to="你" name="摸摸头">\n【人称】她\n【动作】摸摸头\n【描写】她轻轻摸了摸你的头。\n</action>' }],
    source: { kind: 'action-action', summary: '你的动作：摸摸头' },
  };
  const match = action.match['user/message']({ data: message });
  assert.deepEqual(match, { id: 'm1', role: 'start' });
  assert.equal(action.match['user/message']({ data: { id: 'x', source: { kind: 'user' } } }), null);

  const state = action.start({}, { event: { data: message } });
  assert.equal(state.actor, 'user');
  assert.equal(state.name, '摸摸头');
  assert.equal(state.detail, '她轻轻摸了摸你的头。');
});
