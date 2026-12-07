# Wisp

Wisp turns a sensitive message into a private, expiring, one-time link. The
message is encrypted before storage; the access key remains in the URL
fragment and is never sent as part of the HTTP request URL.

## Features

- One-time secret sharing, with optional password protection.
- Expirations from five minutes to one week.
- Early revocation with a one-time revocation token.
- AES-256-GCM content encryption and SHA-256 token hashes.
- Neon Postgres storage through Drizzle, with atomic one-time consumption.
- Responsive Next.js Pages Router UI and versioned API Routes.

## Stack

This pnpm/Turborepo workspace contains the Next.js application in `apps/web`.
Vercel deploys it as a Node.js application, with Neon Postgres for persistence
and Vercel Cron for expired-record cleanup. Shared packages provide UI
(`@wisp/ui`), the PostgreSQL schema, contracts, validation, and TypeScript
configuration.

## Local setup

Requirements: Node.js 20.9 or newer, pnpm 9.15.0, and a local PostgreSQL
database.

```sh
pnpm install
cp apps/web/.env.example apps/web/.env.local
```

Edit `DATABASE_URL` for your local PostgreSQL user/database. Generate a
32-byte base64 encryption key with `openssl rand -base64 32` and set
`WISP_ENCRYPTION_KEY_V1` in `.env.local`. Then run:

```sh
pnpm db:migrate
pnpm dev
```

The local application is served at `http://localhost:3000`.

## Engineering checks

Install Git hooks with `pnpm hooks:install` (also run automatically by
`pnpm install`). Pre-commit formats and lints staged files; pre-push runs the
full local verification command.

```sh
pnpm check
pnpm check:full
```

`pnpm check` runs formatting, lint, type checks, documentation, architecture,
unused-code, unit and PostgreSQL integration checks, and a production build.
`pnpm check:full` also runs browser tests. PostgreSQL tests require
`WISP_TEST_DATABASE_URL` to point to a dedicated local test database; they
apply Drizzle migrations and clean up their own test records. Browser tests
also require Playwright Chromium.

Individual commands include `pnpm lint`, `pnpm lint:fix`, `pnpm format`,
`pnpm format:check`, `pnpm typecheck`, `pnpm docs:check`,
`pnpm comments:check`, `pnpm line-length:check`, `pnpm complexity:check`,
`pnpm duplication:check`, `pnpm architecture:check`, `pnpm knip:check`,
`pnpm test:unit`,
`pnpm test:integration`, `pnpm test:e2e`, and `pnpm build`.

The single GitHub Actions workflow runs quality, unit/integration tests,
production build, and browser-test jobs before deployment. See
[docs/engineering-standards.md](docs/engineering-standards.md) for the full
local workflow and
[docs/ci-cd.md](docs/ci-cd.md) for deployment safeguards.

## Deploying on Vercel

Import the repository into Vercel and set the project root directory to
`apps/web`. Connect a Neon Postgres database from the Vercel Marketplace and
provide its pooled `DATABASE_URL`. Set `WISP_BASE_URL`,
`WISP_ENCRYPTION_KEY_V1`, and `CRON_SECRET` for Production and Preview
environments. The gated GitHub Actions deployment applies production
migrations before the Vercel build. `apps/web/vercel.json` schedules cleanup
once daily at 00:00 UTC to support Vercel Hobby and disables automatic Git
deployments, leaving the Vercel CLI deployment in GitHub Actions as the only
production deploy path.

See [docs/deployment.md](docs/deployment.md) for environment setup and
see [docs/ci-cd.md](docs/ci-cd.md) for the required CI gate and controlled
production deployment pipeline.

## Security

See [docs/security.md](docs/security.md) for token, encryption, password,
browser handling, request limits, and key management details.
