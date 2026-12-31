import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSettingsStore, defaultSettings, normalizeSettings, validateSettings } from '../lib/settings-store.js';
import { DEFAULT_ACTIONS, defaultActions } from '../lib/defaults.js';

function withStore(run) {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-action-action-'));
  try {
    return run(createSettingsStore(join(dir, 'settings.json')), dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('默认设置包含内置动作与默认配色', () => {
  const settings = defaultSettings();
  assert.equal(settings.version, 1);
  assert.equal(settings.palette, 'bluepink');
  assert.equal(settings.actions.length, DEFAULT_ACTIONS.length);
  assert.equal(settings.actions[0].id, 'pat');
  assert.equal(validateSettings(settings).length, 0);
});

test('配色可保存、只存动作时保留、非法配色报错、重置回默认', () => {
  withStore((store) => {
    const saved = store.save({ actions: defaultActions(), palette: 'goldpink' });
    assert.equal(saved.palette, 'goldpink');
    assert.equal(store.load().palette, 'goldpink');
    const actionsOnly = store.save({ actions: [{ id: 'pat', name: '摸摸头', description: '摸了摸{ta}', speech: '' }] });
    assert.equal(actionsOnly.palette, 'goldpink');
    assert.equal(store.load().palette, 'goldpink');
    assert.throws(
      () => store.save({ actions: [{ id: 'pat', name: '摸摸头', description: '摸了摸{ta}', speech: '' }], palette: 'nope' }),
      (error) => Array.isArray(error.errors) && error.errors.some((item) => item.includes('配色')),
    );
    assert.equal(store.load().palette, 'goldpink');
    assert.equal(store.reset().palette, 'bluepink');
  });
});

test('没有文件时读默认，重置后文件消失', () => {
  withStore((store, dir) => {
    assert.equal(store.load().actions.length, DEFAULT_ACTIONS.length);
    store.save({ actions: [{ id: 'pat', name: '改过的名字', description: '摸了摸{ta}', speech: '' }] });
    assert.ok(existsSync(join(dir, 'settings.json')));
    assert.equal(store.load().actions.length, 1);
    assert.equal(store.load().actions[0].name, '改过的名字');
    const reset = store.reset();
    assert.equal(reset.actions.length, DEFAULT_ACTIONS.length);
    assert.equal(existsSync(join(dir, 'settings.json')), false);
  });
});

test('保存后往返保持', () => {
  withStore((store) => {
    const saved = store.save({
      actions: [
        { id: 'pat', name: '摸摸头', description: '轻轻摸了摸{ta}的头', speech: '乖。' },
        { id: 'zz', name: '新动作', description: '比了个心给{ta}', speech: '' },
      ],
    });
    assert.equal(saved.actions.length, 2);
    assert.equal(saved.actions[1].id, 'zz');
    assert.equal(store.load().actions[1].name, '新动作');
  });
});

test('normalize 丢掉非法 id / 空名 / 重复 id', () => {
  const normalized = normalizeSettings({
    actions: [
      { id: 'BAD ID', name: '非法', description: '' },
      { id: 'ok', name: '', description: '' },
      { id: 'ok', name: '好', description: '' },
      { id: 'ok', name: '重复', description: '' },
    ],
  });
  assert.deepEqual(normalized.actions.map((item) => item.id), ['ok']);
  assert.equal(normalized.actions[0].name, '好');
});

test('全被丢掉时退回默认', () => {
  const normalized = normalizeSettings({ actions: [{ id: 'x', name: '' }] });
  assert.equal(normalized.actions.length, DEFAULT_ACTIONS.length);
});

test('validate 报出重复 id 与空动作', () => {
  const errors = validateSettings({
    actions: [
      { id: 'a', name: '甲', description: '', speech: '' },
      { id: 'a', name: '乙', description: '', speech: '' },
    ],
  });
  assert.ok(errors.some((item) => item.includes('id 重复')));
  assert.ok(validateSettings({ actions: [] }).some((item) => item.includes('至少要有一个动作')));
});

test('人称可以单独保存、校验并恢复默认', () => {
  withStore((store) => {
    const saved = store.save({ pronouns: { her: '白', you: '小满' } });
    assert.deepEqual(saved.pronouns, { her: '白', you: '小满' });
    assert.equal(saved.actions.length, DEFAULT_ACTIONS.length);
    assert.equal(saved.palette, 'bluepink');
    assert.deepEqual(store.load().pronouns, { her: '白', you: '小满' });
    assert.throws(
      () => store.save({ pronouns: { her: '', you: '小满' } }),
      (error) => Array.isArray(error.errors) && error.errors.some((item) => item.includes('人称')),
    );
    assert.deepEqual(store.load().pronouns, { her: '白', you: '小满' });
    assert.deepEqual(store.reset().pronouns, { her: '她', you: '你' });
  });
});

test('save 校验失败会抛出并带 errors，不落盘', () => {
  withStore((store, dir) => {
    assert.throws(() => store.save({ actions: [] }), (error) => Array.isArray(error.errors) && error.errors.length > 0);
    assert.equal(existsSync(join(dir, 'settings.json')), false);
    assert.throws(
      () => store.save({ actions: [{ id: 'BAD ID', name: '坏', description: '', speech: '' }] }),
      (error) => Array.isArray(error.errors) && error.errors.some((item) => item.includes('id')),
    );
    assert.equal(existsSync(join(dir, 'settings.json')), false);
  });
});
