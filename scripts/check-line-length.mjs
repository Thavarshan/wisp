import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import console from 'node:console';
import process from 'node:process';

const allowedExtensions = new Set([
  '.cjs',
  '.css',
  '.html',
  '.js',
  '.json',
  '.jsonc',
  '.md',
  '.mjs',
  '.sh',
  '.toml',
  '.ts',
  '.tsx',
  '.yaml',
  '.yml',
]);

const ignoredDirectories = new Set([
  '.next',
  'coverage',
  'dist',
  'migrations',
  'node_modules',
  'playwright-report',
  'test-results',
]);
const ignoredFiles = new Set(['AGENTS.md', 'next-env.d.ts', 'pnpm-lock.yaml']);
const providedFiles = process.argv.slice(2);
const files = providedFiles.length
  ? providedFiles.map((file) =>
      path.relative(process.cwd(), path.resolve(file)),
    )
  : execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], {
      encoding: 'utf8',
    })
      .split('\0')
      .filter(Boolean);

const violations = [];

for (const file of files) {
  const normalizedPath = file.split(path.sep).join('/');
  if (
    !allowedExtensions.has(path.extname(file)) ||
    ignoredFiles.has(path.basename(file)) ||
    normalizedPath
      .split('/')
      .some((directory) => ignoredDirectories.has(directory))
  ) {
    continue;
  }

  const contents = readFileSync(file, 'utf8');
  contents.split(/\r?\n/).forEach((line, index) => {
    if (line.length > 80) {
      violations.push(
        `${normalizedPath}:${index + 1} (${line.length} characters)`,
      );
    }
  });
}

if (violations.length) {
  console.error(
    `Lines must be at most 80 characters:\n${violations.join('\n')}`,
  );
  process.exitCode = 1;
} else {
  console.log('All checked lines are at most 80 characters.');
}
