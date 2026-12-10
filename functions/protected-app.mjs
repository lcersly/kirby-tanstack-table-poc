import express from 'express';
import { Buffer } from 'node:buffer';
import console from 'node:console';
import { createHash, timingSafeEqual } from 'node:crypto';
import { extname } from 'node:path';

function digest(value) {
  return createHash('sha256').update(value).digest();
}

export function createProtectedApp({ publicDirectory, getPassword }) {
  const app = express();
  app.disable('x-powered-by');
  app.use((request, response, next) => {
    response.set('Cache-Control', 'private, no-store');
    response.set('Vary', 'Authorization');
    response.set('X-Content-Type-Options', 'nosniff');

    const password = getPassword();
    if (!password) {
      console.error('DEMO_PASSWORD is not configured. Refusing to serve the demo.');
      response.status(503).send('Demo unavailable.');
      return;
    }

    const authorization = request.get('authorization') ?? '';
    const match = /^Basic ([A-Za-z0-9+/]+={0,2})$/i.exec(authorization);
    const credentials = match ? Buffer.from(match[1], 'base64') : Buffer.alloc(0);
    // Hash both sides so timingSafeEqual always compares fixed-length buffers.
    const authenticated = timingSafeEqual(digest(credentials), digest(`demo:${password}`));
    if (!match || !authenticated) {
      response.set('WWW-Authenticate', 'Basic realm="Payment demo", charset="UTF-8"');
      response.status(401).send('Authentication required.');
      return;
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.set('Allow', 'GET, HEAD');
      response.status(405).send('Method not allowed.');
      return;
    }
    next();
  });

  app.use(
    express.static(publicDirectory, { dotfiles: 'deny', cacheControl: false, redirect: false }),
  );
  app.use((request, response, next) => {
    if (
      extname(request.path) ||
      request.path.split('/').some((part) => part.startsWith('.')) ||
      !request.accepts('html')
    ) {
      response.status(404).send('Not found.');
      return;
    }
    response.sendFile('index.html', { root: publicDirectory, cacheControl: false }, (error) => {
      if (error) next(error);
    });
  });
  app.use((error, request, response, next) => {
    console.error('Protected demo file request failed.', error);
    if (response.headersSent) {
      next(error);
      return;
    }
    response.status(500).send('Demo unavailable.');
  });
  return app;
}
