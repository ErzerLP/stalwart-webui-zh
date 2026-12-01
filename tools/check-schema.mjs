// SPDX-License-Identifier: AGPL-3.0-only
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { localizeSchema } from '../src/i18n/schema.ts';
import dict from '../src/i18n/schema-zh-CN.json' with { type: 'json' };

if (process.argv.length !== 3) throw Error('用法：node tools/check-schema.mjs <schema_oss.json.gz>');
const schema = JSON.parse(gunzipSync(readFileSync(process.argv[2])));
// Detect new *kinds* of text slots too: e.g. if an upstream release introduces
// formField.hint, a check of known display fields alone would falsely pass.
const knownSlots = new Set(
  readFileSync(new URL('./schema-slots.txt', import.meta.url), 'utf8')
    .trim()
    .split('\n'),
);
const newSlots = new Set();
const maps = new Set(['objects', 'fields', 'schemas', 'lists', 'forms', 'enums', 'fields.*.properties']);
const payloads = new Set([
  'fields.*.defaults',
  'lists.*.filtersStatic',
  'lists.*.massActions.[].properties',
  'lists.*.itemActions.[].properties',
]);
function inspect(node, path) {
  if (payloads.has(path)) return; // Configured data may have arbitrary keys and values.
  if (typeof node === 'string') {
    if (!knownSlots.has(path)) newSlots.add(path);
  } else if (Array.isArray(node)) {
    for (const child of node) inspect(child, path + '.[]');
  } else if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node))
      inspect(value, path ? path + '.' + (maps.has(path) ? '*' : key) : key);
  }
}
inspect(schema, '');
for (const slot of newSlots) console.error(`待核对的新 schema 文本属性：${slot}`);

const missing = new Map();
const all = new Set();
localizeSchema(schema, (en, path) => {
  all.add(en);
  if ((!Object.hasOwn(dict, en) || !dict[en]?.trim()) && !missing.has(en)) missing.set(en, path);
  return en;
});
if (!all.size) throw Error('schema 中没有任何展示文案');
for (const [en, path] of missing) console.error(`${path}: ${JSON.stringify(en)}`);
console.log(`社区版 schema：${all.size} 条不同原文，${missing.size} 条待翻译`);
if (missing.size || newSlots.size) process.exitCode = 1;
