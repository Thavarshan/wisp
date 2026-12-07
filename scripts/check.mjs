import { spawnSync } from 'node:child_process';
import console from 'node:console';
import process from 'node:process';

const checks = [
  'format:check',
  'lint',
  'typecheck',
  'docs:check',
  'comments:check',
  'line-length:check',
  'complexity:check',
  'duplication:check',
  'architecture:check',
  'knip:check',
  'test:unit',
  'test:integration',
  'build',
];

for (const check of checks) {
  console.log(`\n> pnpm ${check}\n`);
  const result = spawnSync('pnpm', [check], { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
