import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { URL, fileURLToPath } from 'node:url';

import { createProtectedApp } from './protected-app.mjs';
import { verifyPublicDeployment } from '../scripts/verify-public-deployment.mjs';

const password = 'test-only:p\u00e4ssword';
const authorization = `Basic ${Buffer.from(`demo:${password}`).toString('base64')}`;
const fetch = globalThis.fetch;
const identity = { sourceCommit: 'a'.repeat(40), shortCommit: 'aaaaaaa', kirbyVersion: '12.0.0' };
const html = '<app-root></app-root><script src="/main.js"></script>';

async function fixture(t, getPassword = () => password) {
  const directory = mkdtempSync(fileURLToPath(new URL('./.test-static-', import.meta.url)));
  mkdirSync(join(directory, 'assets'));
  writeFileSync(join(directory, 'index.html'), html);
  writeFileSync(join(directory, 'main.js'), 'const labels="Demo aaaaaaa Kirby 12.0.0";');
  writeFileSync(join(directory, 'styles.css'), 'body { color: black; }');
  writeFileSync(join(directory, 'assets/icon.svg'), '<svg></svg>');
  writeFileSync(join(directory, 'assets/font.woff2'), 'font fixture');
  writeFileSync(join(directory, 'demo-version.json'), JSON.stringify(identity));
  const server = createProtectedApp({ publicDirectory: directory, getPassword }).listen(
    0,
    '127.0.0.1',
  );
  t.after(() => {
    server.closeAllConnections();
    server.close();
    rmSync(directory, { recursive: true, force: true });
  });
  await once(server, 'listening');
  return new URL(`http://127.0.0.1:${server.address().port}`);
}

test('protects the shell, deep links, bundles, metadata, styles, icons and fonts', async (t) => {
  const siteUrl = await fixture(t);
  for (const path of [
    '/',
    '/index.html',
    '/prototype/payment-overview',
    '/main.js',
    '/demo-version.json',
    '/styles.css',
    '/assets/icon.svg',
    '/assets/font.woff2',
  ]) {
    const url = new URL(path, siteUrl);
    for (const header of [
      undefined,
      'Basic !!!',
      'Bearer invalid',
      `Basic ${Buffer.from(`demo:${password}x`).toString('base64')}`,
      `Basic ${Buffer.from(`other:${password}`).toString('base64')}`,
    ]) {
      const denied = await fetch(url, { headers: header ? { Authorization: header } : {} });
      assert.equal(denied.status, 401, path);
      assert.match(denied.headers.get('www-authenticate'), /^Basic /);
      assert.equal(await denied.text(), 'Authentication required.');
      assert.equal(denied.headers.get('cache-control'), 'private, no-store');
    }
    const allowed = await fetch(url, { headers: { Authorization: authorization } });
    assert.equal(allowed.status, 200, path);
    assert.equal(allowed.headers.get('cache-control'), 'private, no-store');
    assert.equal((await fetch(url)).status, 401, path);
    const head = await fetch(url, { method: 'HEAD', headers: { Authorization: authorization } });
    assert.equal(head.status, 200, path);
    assert.equal(await head.text(), '');
  }
});

test('serves the SPA only for routes, not missing assets, and refuses writes', async (t) => {
  const siteUrl = await fixture(t);
  const headers = { Authorization: authorization };
  const deepLink = await fetch(new URL('/prototype/table-playground', siteUrl), { headers });
  assert.equal(await deepLink.text(), html);
  for (const path of ['/missing.js', '/assets/missing.svg', '/.env']) {
    assert.equal((await fetch(new URL(path, siteUrl), { headers })).status, 404);
  }
  assert.equal((await fetch(siteUrl, { method: 'POST', headers })).status, 405);
});

test('fails closed when the password is missing', async (t) => {
  const siteUrl = await fixture(t, () => '');
  const response = await fetch(siteUrl, { headers: { Authorization: authorization } });
  assert.equal(response.status, 503);
  assert.equal(await response.text(), 'Demo unavailable.');
});

test('the deployment verifier exercises the real HTTP authentication handler', async (t) => {
  const siteUrl = await fixture(t);
  await verifyPublicDeployment({ siteUrl, expectedIdentity: identity, password });
});
