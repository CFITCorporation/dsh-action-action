import test from 'node:test';
import assert from 'node:assert/strict';
import { createPendingStore } from '../lib/pending.js';

test('按会话隔离地武装、查看、消费', () => {
  const store = createPendingStore(60_000, () => 1000);
  store.arm('s1', { actionId: 'pat', speech: '乖', note: '' });
  store.arm('s2', { actionId: 'poke' });
  assert.equal(store.peek('s1').actionId, 'pat');
  assert.equal(store.peek('s2').speech, '');
  assert.equal(store.peek('missing'), null);
  assert.equal(store.take('s1').actionId, 'pat');
  assert.equal(store.peek('s1'), null);
  assert.equal(store.peek('s2').actionId, 'poke');
  assert.equal(store.size(), 1);
});

test('过期的武装被清掉', () => {
  let now = 0;
  const store = createPendingStore(1000, () => now);
  store.arm('s1', { actionId: 'pat' });
  now = 1001;
  assert.equal(store.peek('s1'), null);
  assert.equal(store.take('s1'), null);
  assert.equal(store.size(), 0);
});

test('重新武装会刷新时间', () => {
  let now = 0;
  const store = createPendingStore(1000, () => now);
  store.arm('s1', { actionId: 'pat' });
  now = 900;
  store.arm('s1', { actionId: 'pat', speech: '新话语' });
  now = 1500;
  assert.equal(store.peek('s1').speech, '新话语');
});

test('clear 只清对应会话', () => {
  const store = createPendingStore(60_000, () => 0);
  store.arm('s1', { actionId: 'pat' });
  store.arm('s2', { actionId: 'hug' });
  store.clear('s1');
  assert.equal(store.peek('s1'), null);
  assert.equal(store.peek('s2').actionId, 'hug');
});
