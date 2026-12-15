import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import test from 'node:test';
import { URL } from 'node:url';

import { verifyPublicDeployment } from './verify-public-deployment.mjs';

const siteUrl = new URL('https://kirby-tanstack-table-poc.web.app/');
const expectedIdentity = {
  sourceCommit: '0f3afc2b3d527246947d015d625eebc215cb6129',
  shortCommit: '0f3afc2',
  kirbyVersion: '12.0.0',
};
const html = '<app-root></app-root><script src="/main.js" type="module"></script>';
const password = 'verification-test-only';
const authorization = `Basic ${Buffer.from(`demo:${password}`).toString('base64')}`;

function createFetch(identity = expectedIdentity) {
  const files = new Map([
    ['/', html],
    ['/prototype/payment-overview', html],
    ['/demo-version.json', JSON.stringify(identity)],
    ['/main.js', 'loadComponent:()=>import("./payment.js")'],
    ['/payment.js', 'const demo="0f3afc2";const kirby="12.0.0";const labels="Kirby Demo "'],
  ]);
  const requestedPaths = [];

  return {
    requestedPaths,
    fetchImpl: async (url, options) => {
      const path = new URL(url).pathname;
      requestedPaths.push(path);
      assert.equal(options.redirect, 'error');
      const authenticated = options.headers.Authorization === authorization;
      const body = files.get(path);
      return {
        ok: authenticated && body !== undefined,
        status: !authenticated ? 401 : body === undefined ? 404 : 200,
        headers: {
          get: (name) => {
            if (name === 'www-authenticate') return 'Basic realm="Payment demo"';
            if (name === 'cache-control') return 'private, no-store';
            return path.endsWith('.js') ? 'text/javascript' : 'text/html';
          },
        },
        text: async () => body,
        json: async () => JSON.parse(body),
      };
    },
  };
}

test('verifies public root, payment route, marker, and lazy-loaded app code', async () => {
  const { fetchImpl, requestedPaths } = createFetch();

  await verifyPublicDeployment({ siteUrl, expectedIdentity, password, fetchImpl });

  assert.ok(requestedPaths.includes('/'));
  assert.ok(requestedPaths.includes('/prototype/payment-overview'));
  assert.ok(requestedPaths.includes('/payment.js'));
});

test('rejects a public release marker from a different checked artifact', async () => {
  const { fetchImpl } = createFetch({ ...expectedIdentity, shortCommit: 'different' });

  await assert.rejects(
    verifyPublicDeployment({ siteUrl, expectedIdentity, password, fetchImpl }),
    /does not match the checked CI artifact/,
  );
});

test('rejects a public asset bypass even when the pages require authentication', async () => {
  const { fetchImpl } = createFetch();
  await assert.rejects(
    verifyPublicDeployment({
      siteUrl,
      expectedIdentity,
      password,
      fetchImpl: (url, options) =>
        fetchImpl(
          url,
          url.pathname === '/main.js'
            ? { ...options, headers: { Authorization: authorization } }
            : options,
        ),
    }),
    /Expected an uncached Basic Auth 401 for \/main.js/,
  );
});

test('rejects an incorrect verification password', async () => {
  const { fetchImpl } = createFetch();
  await assert.rejects(
    verifyPublicDeployment({ siteUrl, expectedIdentity, password: 'wrong', fetchImpl }),
    /Expected an uncached authenticated 200/,
  );
});

test('fails before requesting the site when the verification password is missing', async () => {
  const { fetchImpl, requestedPaths } = createFetch();
  await assert.rejects(
    verifyPublicDeployment({ siteUrl, expectedIdentity, fetchImpl }),
    /DEMO_PASSWORD is required/,
  );
  assert.deepEqual(requestedPaths, []);
});
