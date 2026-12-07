import { spawnSync } from 'node:child_process';
import console from 'node:console';
import process from 'node:process';

const databaseUrl = process.env.WISP_TEST_DATABASE_URL;

if (!databaseUrl) {
  console.error(
    'WISP_TEST_DATABASE_URL must point to a ' +
      'dedicated PostgreSQL test database.',
  );
  process.exit(1);
}

if (!/^postgres(?:ql)?:\/\//.test(databaseUrl)) {
  console.error('WISP_TEST_DATABASE_URL must use the PostgreSQL URL scheme.');
  process.exit(1);
}

const env = {
  ...process.env,
  DATABASE_URL: databaseUrl,
  WISP_BASE_URL: process.env.WISP_BASE_URL ?? 'http://127.0.0.1:3100',
};

for (const args of [
  ['--filter', '@wisp/database', 'db:migrate'],
  ['build'],
  ['--filter', '@wisp/web', 'test:e2e'],
]) {
  const result = spawnSync('pnpm', args, { stdio: 'inherit', env });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
