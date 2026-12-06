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

## Commands

```sh
pnpm dev
pnpm build
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm db:generate
pnpm db:migrate
pnpm format
```

Browser tests use the configured PostgreSQL database. The GitHub Actions
workflow provisions a temporary PostgreSQL service for the lifecycle tests.

## Deploying on Vercel

Import the repository into Vercel and set the project root directory to
`apps/web`. Connect a Neon Postgres database from the Vercel Marketplace and
provide its pooled `DATABASE_URL`. Set `WISP_BASE_URL`,
`WISP_ENCRYPTION_KEY_V1`, and `CRON_SECRET` for Production and Preview
environments. Vercel's build runs Drizzle migrations before building Next.js;
`apps/web/vercel.json` schedules cleanup once daily at 00:00 UTC to support
Vercel Hobby.

See [docs/deployment.md](docs/deployment.md) for environment setup and
see [docs/ci-cd.md](docs/ci-cd.md) for the required CI gate and controlled
production deployment pipeline.

## Security

See [docs/security.md](docs/security.md) for token, encryption, password,
browser handling, request limits, and key management details.
