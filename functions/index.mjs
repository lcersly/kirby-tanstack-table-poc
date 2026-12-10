import { defineSecret } from 'firebase-functions/params';
import { onRequest } from 'firebase-functions/v2/https';
import { URL, fileURLToPath } from 'node:url';

import { createProtectedApp } from './protected-app.mjs';

const demoPassword = defineSecret('DEMO_PASSWORD');

export const protectedApp = onRequest(
  {
    region: 'us-central1',
    memory: '128MiB',
    cpu: 'gcf_gen1',
    concurrency: 1,
    minInstances: 0,
    maxInstances: 1,
    timeoutSeconds: 30,
    invoker: 'public',
    secrets: [demoPassword],
  },
  createProtectedApp({
    publicDirectory: fileURLToPath(new URL('./public/', import.meta.url)),
    getPassword: () => demoPassword.value(),
  }),
);
