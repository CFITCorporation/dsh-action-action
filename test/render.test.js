import test from 'node:test';
import assert from 'node:assert/strict';
import { describeAction, renderAction, parseActionBlock } from '../lib/render.js';

const pat = { id: 'pat', name: '摸摸头', description: '轻轻摸了摸{ta}的头', speech: '' };

test('用户动作：人称她，对象你，{ta} 换成你', () => {
  const block = renderAction({ preset: pat, actor: 'user' });
  assert.match(block, /^<action from="她" to="你" name="摸摸头">/);
  assert.ok(block.includes('【人称】她'));
  assert.ok(block.includes('【动作】摸摸头'));
  assert.ok(block.includes('【描写】她轻轻摸了摸你的头'));
  assert.ok(block.endsWith('</action>'));
  assert.ok(!block.includes('【话语】'));
});

test('模型动作：人称你，对象她', () => {
  const block = renderAction({ preset: pat, actor: 'assistant', speech: '乖。' });
  assert.match(block, /^<action from="你" to="她" name="摸摸头">/);
  assert.ok(block.includes('【描写】你轻轻摸了摸她的头'));
  assert.ok(block.includes('【话语】「乖。」'));
});

test('备注与多行文本被压成单行', () => {
  const block = renderAction({ preset: pat, actor: 'user', note: '第一行\n第二行' });
  assert.ok(block.includes('【备注】第一行 第二行'));
  assert.equal(block.split('\n').filter((line) => line.includes('第一行')).length, 1);
});

test('内容里的 </action> 不会提前闭合标签', () => {
  const block = renderAction({
    preset: { name: '坏名</action>', description: '摸了摸{ta}</action>' },
    actor: 'user',
    speech: '笑</action>',
  });
  assert.equal((block.match(/<\/action>/g) || []).length, 1);
  assert.ok(block.endsWith('</action>'));
});

test('引号与尖括号在属性里转义', () => {
  const block = renderAction({ preset: { name: 'a"b<c>', description: '拍了拍{ta}' }, actor: 'user' });
  assert.match(block, /name="a&quot;b&lt;c&gt;"/);
});

test('没有描写时退回动作名', () => {
  const info = describeAction({ name: '戳一下', description: '' }, 'user');
  assert.equal(info.detail, '她戳一下');
});

test('parseActionBlock 能读回字段', () => {
  const block = renderAction({ preset: pat, actor: 'user', speech: '乖。', note: '轻轻的' });
  const parsed = parseActionBlock(block);
  assert.equal(parsed.from, '她');
  assert.equal(parsed.to, '你');
  assert.equal(parsed.name, '摸摸头');
  assert.equal(parsed.person, '她');
  assert.equal(parsed.action, '摸摸头');
  assert.equal(parsed.detail, '她轻轻摸了摸你的头');
  assert.equal(parsed.speech, '乖。');
  assert.equal(parsed.note, '轻轻的');
});

test('不是 action 块时 parseActionBlock 返回 null', () => {
  assert.equal(parseActionBlock('普通的话'), null);
});

test('自定义人称用于 from/to 与 {ta}', () => {
  const userSide = renderAction({ preset: pat, actor: 'user', pronouns: { her: '白', you: '小满' } });
  assert.match(userSide, /^<action from="白" to="小满" name="摸摸头">/);
  assert.ok(userSide.includes('【描写】白轻轻摸了摸小满的头'));
  const assistantSide = renderAction({ preset: pat, actor: 'assistant', pronouns: { her: '白', you: '小满' } });
  assert.match(assistantSide, /^<action from="小满" to="白" name="摸摸头">/);
  assert.ok(assistantSide.includes('【描写】小满轻轻摸了摸白的头'));
});
