import { spawnSync } from 'node:child_process';
import console from 'node:console';
import process from 'node:process';

const checks = {
  comments: ['--rule', 'no-warning-comments: error'],
  complexity: [
    '--rule',
    'complexity: [error, 15]',
    '--rule',
    'max-depth: [error, 4]',
  ],
};

const rules = checks[process.argv[2]];
if (!rules) {
  console.error('Choose an ESLint check: comments or complexity.');
  process.exit(1);
}

const result = spawnSync(
  'pnpm',
  ['exec', 'eslint', 'apps', 'packages', 'scripts', ...rules],
  { stdio: 'inherit' },
);
if (result.error) throw result.error;
process.exit(result.status ?? 1);
