# Contributing to Wisp

Thanks for taking the time to improve Wisp. This guide covers the local
workflow, commit conventions, and review expectations.

By participating, you agree to follow the
[Code of Conduct](.github/CODE_OF_CONDUCT.md).

## Before you start

- Search existing [issues](https://github.com/Thavarshan/wisp/issues) and
  [pull requests](https://github.com/Thavarshan/wisp/pulls) before opening a
  new one.
- Use [GitHub Discussions](https://github.com/Thavarshan/wisp/discussions) for
  usage questions and early ideas.
- Report vulnerabilities privately through the repository's security advisory
  form. Read [SECURITY.md](SECURITY.md) first and never include secrets in a
  public issue.
- Keep changes focused. Separate unrelated refactors from behavior changes.

## Local setup

Install Node.js 20.9 or newer, pnpm 9.15.0, and PostgreSQL. Then:

```sh
git clone https://github.com/Thavarshan/wisp.git
cd wisp
pnpm install
cp apps/web/.env.example apps/web/.env.local
pnpm db:migrate
pnpm dev
```

Fill in `apps/web/.env.local` before migrating. The full environment and test
instructions are in [docs/development.md](docs/development.md).

## Branches and commits

Create a short branch from `main`:

```text
feat/secret-expiration
fix/revoke-rate-limit
docs/deployment-guide
chore/update-tooling
security/token-handling
```

Use [Conventional Commits](https://www.conventionalcommits.org/) for commit
and pull-request titles. Common types are `feat`, `fix`, `docs`, `refactor`,
`test`, `build`, `ci`, and `chore`. Use a scope when it adds context:

```text
feat(web): add two-day expiration option
fix(api): return 404 for unknown secret IDs
docs(readme): document the one-time reveal flow
test(crypto): cover malformed password hashes
ci(deploy): verify the checked-out commit
```

Write the summary in the imperative mood and keep the subject short. Explain
the reason for the change in the body when it is not obvious.

## Pull requests

1. Keep the change scoped to one problem.
2. Add or update tests for behavior changes.
3. Update documentation when setup, APIs, security, or deployment changes.
4. Run `pnpm check` locally. Run `pnpm check:full` for browser changes.
5. Include before/after screenshots for visible UI changes.
6. Confirm that no secrets, tokens, or private data are included.
7. Add a changelog entry under `Unreleased` for notable user-facing changes.

The `main` branch is protected. Pull requests must pass the `ci-gate` check
and keep the branch up to date before merging. The repository currently uses
zero required approvals because it has a single maintainer; add approvals
when the maintainer group grows.

## Code style

- Prettier owns formatting, including the 80-character print width.
- ESLint and TypeScript strictness are mandatory; do not lower thresholds to
  make a check pass.
- Explain non-obvious decisions in code comments and exported TSDoc blocks.
- Avoid new dependencies when the existing workspace already solves the
  problem.
- Do not add automated dependency-update bots or Dependabot configuration.

## Testing

| Command                 | Scope                               |
| ----------------------- | ----------------------------------- |
| `pnpm test:unit`        | Isolated Vitest tests               |
| `pnpm test:integration` | PostgreSQL-backed persistence tests |
| `pnpm test:e2e`         | Playwright browser lifecycle tests  |
| `pnpm test:smoke`       | Deployed-environment smoke tests    |
| `pnpm check`            | All mandatory non-browser checks    |
| `pnpm check:full`       | `pnpm check` plus browser tests     |

Integration and browser tests require `WISP_TEST_DATABASE_URL` pointing to a
dedicated test database. Never point it at production. See
[docs/engineering-standards.md](docs/engineering-standards.md) for the full
check list and environment details.

## Review and releases

Maintainers review for correctness, security, test coverage, and fit with the
existing architecture. Releases follow
[docs/release-process.md](docs/release-process.md). Security fixes should be
prepared privately and disclosed after a fix is available.
