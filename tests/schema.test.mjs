import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

function fixture() {
  return {
    objects: {},
    schemas: {},
    fields: { Example: { defaults: { title: 'Settings', description: 'Name' }, properties: {} } },
    lists: {
      Example: {
        title: 'Settings',
        columns: [{ name: 'Name', label: 'Name' }],
        massActions: [{ type: 'setProperty', label: 'Name', properties: { title: 'Name', label: 'Settings' } }],
      },
    },
    forms: { Example: { sections: [{ fields: [{ name: 'Name', label: 'Name', placeholder: 'Example later' }] }] } },
    enums: { Example: [{ name: 'Settings', label: 'Settings' }] },
    dashboards: [],
    layouts: [
      { name: 'Settings', icon: 'Settings', items: [{ link: { name: 'Name', icon: 'Name', viewName: 'Name' } }] },
    ],
  };
}

test('界面能显示中文，未知文案回退；路由、JMAP、权限和后端默认值均保留', async () => {
  const { localizeSchema } = await import('../src/i18n/schema.ts');
  const original = fixture();
  const zh = localizeSchema(original, (en) => ({ Name: '名称', Settings: '设置' })[en] ?? en);
  assert.deepEqual(zh.layouts[0], {
    name: 'Settings',
    displayName: '设置',
    icon: 'Settings',
    items: [{ link: { name: '名称', icon: 'Name', viewName: 'Name' } }],
  });
  assert.deepEqual(zh.fields.Example.defaults, original.fields.Example.defaults);
  assert.deepEqual(zh.lists.Example.massActions[0].properties, original.lists.Example.massActions[0].properties);
  assert.deepEqual(zh.forms.Example.sections[0].fields[0], {
    name: 'Name',
    label: '名称',
    placeholder: 'Example later',
  });
  assert.deepEqual(zh.enums.Example[0], { name: 'Settings', label: '设置' });
  assert.equal(original.layouts[0].items[0].link.name, 'Name');
});

test('上游新增文本附带字段位置并阻止发布', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'webui-schema-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'schema.json.gz');
  writeFileSync(path, gzipSync(JSON.stringify(fixture())));
  const { status, stdout, stderr } = spawnSync(process.execPath, ['tools/check-schema.mjs', path], {
    encoding: 'utf8',
  });
  assert.equal(status, 1);
  assert.match(stdout + stderr, /forms.*Example.*Name.*Example later/);
});

test('上游新增展示属性，即使译库已含其值，也需要核实展示代码', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'webui-schema-shape-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'schema.json.gz');
  const schema = fixture();
  schema.forms.Example.sections[0].fields[0].placeholder = 'Name';
  schema.forms.Example.sections[0].fields[0].hint = 'Name';
  writeFileSync(path, gzipSync(JSON.stringify(schema)));
  const { status, stderr } = spawnSync(process.execPath, ['tools/check-schema.mjs', path], { encoding: 'utf8' });
  assert.equal(status, 1);
  assert.match(stderr, /forms.*hint/);
});
