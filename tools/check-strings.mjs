// SPDX-License-Identifier: AGPL-3.0-only
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

function flatten(obj, prefix = '', map = new Map()) {
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? prefix + '.' + key : key;
    if (typeof value === 'string') map.set(path, value);
    else if (value && typeof value === 'object' && !Array.isArray(value)) flatten(value, path, map);
    else throw new Error('无效的词条 [' + path + ']');
  }
  return map;
}

function variables(value) {
  return [...value.matchAll(/{{\s*([^{}]+?)\s*}}/g)].map(m => m[1]).sort().join('\n');
}

export function checkStrings(english, reviewed, chinese) {
  const source = flatten(english), previous = flatten(reviewed), target = flatten(chinese);
  const errors = [];
  for (const [key, value] of source) {
    if (previous.get(key) !== value) errors.push('原文待审 [' + key + '] ' + JSON.stringify(value));
    if (!target.get(key)?.trim()) errors.push('缺少译文 [' + key + ']');
    else if (variables(value) !== variables(target.get(key))) errors.push('插值不匹配 [' + key + ']');
  }
  for (const key of new Set([...previous.keys(), ...target.keys()])) {
    if (!source.has(key)) errors.push('上游已移除此词条 [' + key + ']');
  }
  return errors;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const load = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
  const source = load('../src/i18n/en.json');
  const errors = checkStrings(source, load('./reviewed-en.json'), load('../src/i18n/zh-CN.json'));
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
  } else {
    console.log('固定词条通过检查：' + flatten(source).size + ' 条。');
  }
}
