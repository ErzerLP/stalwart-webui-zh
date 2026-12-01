import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';

const load = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url)));
test('登录、设置向导和邮件规则有中文，插值能供 i18next 展开', () => {
  const zh = load('../src/i18n/zh-CN.json');
  assert.match(zh.login.title, /登录/);
  assert.match(zh.bootstrap.stepOf, /\{\{current\}\}/);
  assert.match(zh.mailRules.builder.addException, /例外/);
});

test('固定词条的原意变化、缺译、残留旧键和插值损坏分别报告', async () => {
  const { checkStrings } = await import('../tools/check-strings.mjs');
  const original = { a: 'Save now', b: 'Copy {{name}}', c: 'New item' };
  const errors = checkStrings(original, { a: 'Save', b: original.b }, { a: '保存', b: '复制 {{id}}', d: '过期' });
  for (const key of ['a', 'b', 'c', 'd']) assert.ok(errors.some(line => line.includes('[' + key + ']')));
  assert.deepEqual(checkStrings({ ok: 'Send {{n}} from {{who}}' }, { ok: 'Send {{n}} from {{who}}' }, { ok: '{{who}} 发送 {{n}}' }), []);
});

test('界面默认为简中，显式切换跨登录生效，禁用本地存储不影响本页', async () => {
  const { chooseLanguage } = await import('../src/i18n/language.ts');
  const values = new Map();
  const storage = () => ({ getItem: k => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) });
  assert.equal(chooseLanguage('', storage), 'zh-CN');
  assert.equal(chooseLanguage('?lang=en', storage), 'en');
  assert.equal(chooseLanguage('?code=oauth&state=ok', storage), 'en');
  assert.equal(chooseLanguage('?lang=unknown', storage), 'en');
  assert.equal(chooseLanguage('?lang=zh-CN', storage), 'zh-CN');
  assert.equal(chooseLanguage('?lang=en', () => { throw Error('blocked'); }), 'en');
});
