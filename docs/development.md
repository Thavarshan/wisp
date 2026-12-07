# Development

## Requirements

- Node.js 20.9 or newer.
- pnpm 9.15.0 through Corepack or a direct install.
- PostgreSQL for local development.
- Playwright Chromium only when running browser tests.

## Install

```sh
git clone https://github.com/Thavarshan/wisp.git
cd wisp
pnpm install
cp apps/web/.env.example apps/web/.env.local
```

`pnpm install` also installs the Husky Git hooks. The workspace uses a frozen
lockfile in CI, so commit `pnpm-lock.yaml` changes with dependency changes.

## Environment

Set these values in `apps/web/.env.local`:

| Variable                 | Required | Purpose                             |
| ------------------------ | -------- | ----------------------------------- |
| `DATABASE_URL`           | Yes      | Local PostgreSQL connection string. |
| `WISP_BASE_URL`          | Yes      | Origin used to build share links.   |
| `WISP_ENCRYPTION_KEY_V1` | Yes      | Base64-encoded 32-byte AES key.     |
| `CRON_SECRET`            | Cleanup  | Bearer token for the cleanup route. |
| `WISP_TEST_DATABASE_URL` | Tests    | Dedicated test database URL.        |

Generate values with:

```sh
openssl rand -base64 32
openssl rand -hex 32
```

Use a separate database for `WISP_TEST_DATABASE_URL`. Integration and browser
tests apply migrations and delete their own records; never point them at
production.

## Database

```sh
pnpm db:migrate
pnpm db:generate
```

`pnpm db:migrate` applies pending Drizzle migrations. `pnpm db:generate`
creates a new migration after a schema change; review the generated SQL before
committing it. Migrations live in `packages/database/migrations`.

## Run the app

```sh
pnpm dev
```

The application is served at <http://localhost:3000>. Next.js compiles pages
on demand. The API routes are documented in [api.md](api.md).

## Checks

Run the mandatory non-browser checks before opening a pull request:

```sh
pnpm check
```

Run everything, including the Playwright browser lifecycle suite:

```sh
pnpm check:full
```

Focused commands:

| Command                  | Scope                              |
| ------------------------ | ---------------------------------- |
| `pnpm format`            | Write Prettier formatting          |
| `pnpm format:check`      | Verify formatting                  |
| `pnpm lint`              | ESLint and type-aware rules        |
| `pnpm typecheck`         | TypeScript projects                |
| `pnpm docs:check`        | Markdown and exported TSDoc blocks |
| `pnpm line-length:check` | 80-character source and docs limit |
| `pnpm test:unit`         | Isolated Vitest tests              |
| `pnpm test:integration`  | PostgreSQL integration tests       |
| `pnpm test:e2e`          | Browser lifecycle tests            |
| `pnpm build`             | Production Next.js build           |

## Browser tests

Install Chromium once:

```sh
pnpm --filter @wisp/web exec playwright install chromium
```

Then run `pnpm test:e2e` or `pnpm check:full`. The suite starts its own app
server, applies migrations to the test database, creates synthetic secrets,
and exercises the reveal lifecycle. Reports and traces are written under
`apps/web/playwright-report` and `apps/web/test-results`.

## Git hooks

- Pre-commit runs lint-staged formatting, lint, Markdown, and line-length
  checks on staged files.
- Pre-push runs `pnpm check`.

CI remains authoritative. Do not bypass hooks routinely; if a bypass is
necessary, rerun the full check before pushing.

## Troubleshooting

- **Database connection errors:** confirm `DATABASE_URL` and that PostgreSQL is
  running, then rerun `pnpm db:migrate`.
- **Missing encryption key:** set `WISP_ENCRYPTION_KEY_V1` to exactly 32 bytes
  encoded as base64. A different key cannot decrypt existing test records.
- **Playwright browser missing:** install Chromium with the command above.
- **Stale build output:** use `pnpm build` from the repository root so
  Turborepo can resolve workspace packages in the correct order.
