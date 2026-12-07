import { spawnSync } from 'node:child_process';
import process from 'node:process';

for (const args of [
  [
    'exec',
    'markdownlint-cli2',
    'README.md',
    'CHANGELOG.md',
    'CONTRIBUTING.md',
    'SECURITY.md',
    'SUPPORT.md',
    'docs/**/*.md',
    '.github/**/*.md',
  ],
]) {
  const result = spawnSync('pnpm', args, { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const docblockResult = spawnSync(
  process.execPath,
  ['scripts/check-docblocks.mjs'],
  { stdio: 'inherit' },
);
if (docblockResult.error) throw docblockResult.error;
if (docblockResult.status !== 0) {
  process.exit(docblockResult.status ?? 1);
}
