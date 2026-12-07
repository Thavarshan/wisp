# Engineering standards

Wisp uses one pnpm/Turborepo workspace and one GitHub Actions workflow. The
standards focus on reproducible checks and clear boundaries; design principles
such as KISS, DRY, YAGNI, and SOLID remain code-review judgments rather than
claims made by static analysis.

## Formatting and line length

Prettier is authoritative: two-space indentation, single-quoted JavaScript and
TypeScript strings, semicolons, Tailwind class sorting, and an 80-character
print width. `pnpm format` formats repository files and `pnpm format:check`
checks them without modifying files. Lockfiles, generated build output,
migrations, and generated Next.js declarations are excluded.

The independent `pnpm line-length:check` scans tracked and untracked source,
configuration, and documentation files. It excludes generated output and
lockfiles. Keep prose, comments, and configuration readable by wrapping lines
instead of suppressing this check.

## Lint and static analysis

`pnpm lint` checks application and package code with ESLint and type-aware
TypeScript ESLint rules. It rejects explicit `any`, unused variables,
unhandled promises, unsafe typed operations, unnecessary non-null assertions,
duplicate imports, undocumented TypeScript suppressions, and excessive
complexity or nesting. `pnpm lint:fix` applies safe automatic fixes.

`pnpm typecheck` runs each TypeScript application and library project through
Turborepo. Shared package sources are included in their own strict TypeScript
projects. Compiler settings enable strict null checks, unchecked-index
checking, exact optional properties, unused local/parameter checks, and
fallthrough checking.

`pnpm complexity:check` enforces a cyclomatic complexity limit of 15 and
maximum nesting depth of four. `pnpm duplication:check` detects substantial
repeated source blocks; tests and generated migrations are excluded from the
duplicate-code threshold.

`pnpm architecture:check` prevents circular dependencies, imports from
packages back into the app, and cross-package dependencies that violate
package roles. `pnpm knip:check` reports unused files, exports, and
dependencies; review findings before removing intentionally public exports.
The docblock checker is ignored by Knip because the documentation runner invokes
it indirectly.

## Documentation and comments

`pnpm docs:check` runs markdownlint and an AST-based check requiring
multi-line TSDoc blocks for exported functions and classes in server and
shared-package source. Document intent, parameters, return values, errors,
security behaviour, and non-obvious trade-offs where they add useful context.
Do not write comments that merely restate code.

`pnpm comments:check` rejects TODO/FIXME/XXX warning comments. TypeScript
suppression directives require an explanation. Reviewers should also remove
obsolete or commented-out code and require rationale for workarounds; that
subjective review is not approximated with brittle comment-matching regexes.

## Tests and environment

- `pnpm test:unit` runs isolated Vitest tests.
- `pnpm test:integration` requires `WISP_TEST_DATABASE_URL` pointing to a
  dedicated PostgreSQL database. It applies the Drizzle migrations before
  exercising real secret persistence and cleanup.
- `pnpm test:e2e` requires the same test database and Playwright Chromium. It
  migrates the database, builds the app, and runs browser lifecycle tests.
- `pnpm test:smoke` targets a deployed environment through
  `PLAYWRIGHT_BASE_URL`; it is used after production deployment.

Never point `WISP_TEST_DATABASE_URL` at production. Integration and browser
tests create disposable records and remove them or consume them during each
test. GitHub Actions provisions isolated PostgreSQL services for both test
jobs.

## Git hooks and canonical checks

Husky hooks install through `pnpm hooks:install` or the root `prepare` script.
The pre-commit hook runs lint-staged: formatting, source lint, Markdown checks,
and line-length checks for staged files. The pre-push hook runs `pnpm check`.
Emergency hook bypasses should be exceptional; CI remains authoritative.

`pnpm check` executes all mandatory non-browser checks, tests, and the
production build. `pnpm check:full` additionally runs the browser suite.
Useful focused commands are:

```sh
pnpm lint
pnpm format:check
pnpm typecheck
pnpm docs:check
pnpm comments:check
pnpm line-length:check
pnpm complexity:check
pnpm duplication:check
pnpm architecture:check
pnpm knip:check
pnpm test:unit
pnpm test:integration
pnpm build
```

Resolve failures at the source. Do not ignore lint errors or reduce thresholds
merely to make a check green. CI installs from the frozen pnpm lockfile and
enforces all quality, test, build, and browser checks before its production
gate.

## Commits and releases

Use Conventional Commits for commit and pull-request titles. Keep each pull
request focused, include tests for behavior changes, and update the changelog
for notable user-facing changes. See [CONTRIBUTING.md](../CONTRIBUTING.md) for
the contributor workflow and [release-process.md](release-process.md) for
versioning and tagging.
