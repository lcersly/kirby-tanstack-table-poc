import console from 'node:console';
import { Buffer } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { URL, fileURLToPath } from 'node:url';

const siteUrl = new URL('https://kirby-tanstack-table-poc.web.app/');
const fetch = globalThis.fetch;

function createProtectedFetch(password, fetchImpl) {
  if (typeof password !== 'string' || password.length === 0) {
    throw new Error('DEMO_PASSWORD is required to verify the protected deployment.');
  }
  const authorization = `Basic ${Buffer.from(`demo:${password}`).toString('base64')}`;
  const incorrectAuthorization = `Basic ${Buffer.from(`demo:${password}x`).toString('base64')}`;

  async function expectUnauthorized(url, headers = {}) {
    const response = await fetchImpl(url, { headers, redirect: 'error' });
    if (
      response.status !== 401 ||
      !/^Basic /i.test(response.headers.get('www-authenticate') ?? '') ||
      !response.headers.get('cache-control')?.includes('no-store')
    ) {
      throw new Error(
        `Expected an uncached Basic Auth 401 for ${url.pathname} (HTTP ${response.status}).`,
      );
    }
  }

  return async (url) => {
    await expectUnauthorized(url);
    await expectUnauthorized(url, { Authorization: incorrectAuthorization });
    const response = await fetchImpl(url, {
      headers: { Authorization: authorization },
      redirect: 'error',
    });
    if (response.status !== 200 || !response.headers.get('cache-control')?.includes('no-store')) {
      throw new Error(
        `Expected an uncached authenticated 200 for ${url.pathname} (HTTP ${response.status}).`,
      );
    }
    // Check again after a successful request to catch shared-cache leaks.
    await expectUnauthorized(url);
    return response;
  };
}

export async function verifyPublicDeployment({
  siteUrl,
  expectedIdentity,
  password,
  fetchImpl = globalThis.fetch,
}) {
  const protectedFetch = createProtectedFetch(password, fetchImpl);
  async function getPublicPage(url) {
    const response = await protectedFetch(url);
    if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) {
      throw new Error(
        `Public page verification failed for ${url.pathname} (HTTP ${response.status}).`,
      );
    }

    return response.text();
  }

  const rootHtml = await getPublicPage(siteUrl);
  const deepLink = new URL('/prototype/payment-overview', siteUrl);
  const deepLinkHtml = await getPublicPage(deepLink);

  if (rootHtml !== deepLinkHtml) {
    throw new Error('The public payment-overview deep link did not return the application shell.');
  }

  const identityUrl = new URL('/demo-version.json', siteUrl);
  const identityResponse = await protectedFetch(identityUrl);
  if (!identityResponse.ok) {
    throw new Error(`Public build identity verification failed (HTTP ${identityResponse.status}).`);
  }
  const identity = await identityResponse.json();
  if (
    !identity ||
    identity.sourceCommit !== expectedIdentity.sourceCommit ||
    identity.shortCommit !== expectedIdentity.shortCommit ||
    identity.kirbyVersion !== expectedIdentity.kirbyVersion
  ) {
    throw new Error('The public release identity does not match the checked CI artifact.');
  }

  const scriptSources = Array.from(
    rootHtml.matchAll(/<script\b[^>]*\bsrc=["']([^"']+\.m?js(?:\?[^"']*)?)["'][^>]*>/gi),
    (match) => match[1],
  );

  if (scriptSources.length === 0) {
    throw new Error('The public application shell does not reference a JavaScript bundle.');
  }

  const pendingScripts = [...scriptSources];
  const visitedScripts = new Set();
  const applicationScripts = [];

  while (pendingScripts.length > 0) {
    const source = pendingScripts.pop();
    const scriptUrl = new URL(source, siteUrl);
    if (scriptUrl.origin !== siteUrl.origin) {
      throw new Error(
        'The public application references a JavaScript bundle outside the Firebase site.',
      );
    }

    if (visitedScripts.has(scriptUrl.href)) {
      continue;
    }
    visitedScripts.add(scriptUrl.href);

    const response = await protectedFetch(scriptUrl);
    if (!response.ok) {
      throw new Error(`Public JavaScript bundle verification failed (HTTP ${response.status}).`);
    }

    const script = await response.text();
    applicationScripts.push(script);
    for (const match of script.matchAll(/import\(["']([^"']+\.m?js(?:\?[^"']*)?)["']\)/g)) {
      pendingScripts.push(match[1]);
    }
  }

  const applicationCode = applicationScripts.join('\n');

  if (
    !applicationCode.includes(expectedIdentity.shortCommit) ||
    !applicationCode.includes(expectedIdentity.kirbyVersion) ||
    !applicationCode.includes('Kirby ') ||
    !applicationCode.includes('Demo ')
  ) {
    throw new Error(
      'The public release does not contain the visible selected commit and Kirby version.',
    );
  }
}

async function inspectLiveRelease() {
  const protectedFetch = createProtectedFetch(process.env.DEMO_PASSWORD, fetch);
  const rootResponse = await protectedFetch(siteUrl);
  const identityResponse = await protectedFetch(new URL('/demo-version.json', siteUrl));

  const identity = await identityResponse.json();
  if (
    !identity ||
    typeof identity.sourceCommit !== 'string' ||
    !/^[0-9a-f]{40}$/.test(identity.sourceCommit) ||
    typeof identity.shortCommit !== 'string' ||
    !identity.sourceCommit.startsWith(identity.shortCommit) ||
    typeof identity.kirbyVersion !== 'string'
  ) {
    throw new Error('The live Firebase release marker is invalid.');
  }

  console.info(
    `Observed Firebase root HTTP ${rootResponse.status}; live demo commit ${identity.shortCommit} (${identity.sourceCommit}), Kirby ${identity.kirbyVersion}.`,
  );
}

async function runCli() {
  const mode = process.argv[2];
  if (mode === 'inspect') {
    await inspectLiveRelease();
    return;
  }
  if (mode !== 'verify') {
    throw new Error('Expected mode: verify or inspect.');
  }

  const artifactMarker = resolve('dist/kirby-payment-overview-prototype/browser/demo-version.json');
  const expectedIdentity = JSON.parse(readFileSync(artifactMarker, 'utf8'));
  if (
    typeof expectedIdentity.sourceCommit !== 'string' ||
    !/^[0-9a-f]{40}$/.test(expectedIdentity.sourceCommit) ||
    !expectedIdentity.sourceCommit.startsWith(expectedIdentity.shortCommit)
  ) {
    throw new Error('The checked artifact contains an invalid demo version marker.');
  }
  await verifyPublicDeployment({ siteUrl, expectedIdentity, password: process.env.DEMO_PASSWORD });
  console.info(
    `Verified Basic Auth on the root, payment deep link, marker and bundles for commit ${expectedIdentity.shortCommit} with Kirby ${expectedIdentity.kirbyVersion}.`,
  );
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  runCli().catch((error) => {
    console.error(
      error instanceof Error ? error.message : 'Public deployment verification failed.',
    );
    process.exitCode = 1;
  });
}
