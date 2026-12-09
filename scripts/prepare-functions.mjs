import { cpSync, existsSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const source = resolve('dist/kirby-payment-overview-prototype/browser');
const destination = resolve('functions/public');

if (
  !existsSync(resolve(source, 'index.html')) ||
  !existsSync(resolve(source, 'demo-version.json'))
) {
  throw new Error('Build or download the checked browser artifact before preparing the function.');
}

rmSync(destination, { recursive: true, force: true });
cpSync(source, destination, {
  recursive: true,
  filter: (path) =>
    !path.endsWith('.map') &&
    !path
      .slice(source.length)
      .split('/')
      .some((part) => part.startsWith('.')),
});
