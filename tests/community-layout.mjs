// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
try {
  const { isLinkVisible } = await server.ssrLoadModule('/src/lib/layout.ts');
  const schema = { objects: {} };
  assert.equal(isLinkVisible(schema, 'CustomComponent/NotInThisBuild'), false,
    'If a page is absent from this build its permission rule is absent too; never show it.');
  assert.equal(isLinkVisible(schema, 'CustomComponent/LiveDelivery', undefined, () => false), false);
  assert.equal(isLinkVisible(schema, 'CustomComponent/LiveDelivery', undefined, () => true), true);
} finally {
  await server.close();
}
