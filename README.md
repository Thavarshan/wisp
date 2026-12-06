# Wisp

Wisp turns a sensitive message into a private, expiring, one-time link. The
message is encrypted before storage; the access key remains in the URL
fragment and is never sent as part of the HTTP request URL.

## Features

- One-time secret sharing, with optional password protection.
- Expirations from five minutes to one week.
- Early revocation with a one-time revocation token.
- AES-256-GCM content encryption and SHA-256 token hashes.
- Cloudflare D1 storage, Drizzle ORM, and atomic one-time consumption.
- Responsive Pages Router UI and versioned Next.js API Routes.

## Stack

The repository is a pnpm/Turborepo workspace. `apps/web` is a Next.js
Pages Router application deployed to Cloudflare Workers with
`@opennextjs/cloudflare`. Shared packages provide UI (`@wisp/ui`), D1 schema,
contracts, validation, and TypeScript configuration.

## Requirements and local setup

- Node.js 20.9 or newer (Node 22 recommended).
- pnpm 9.15.0.
- Wrangler authentication and a D1 database for production deployment.

```sh
pnpm install
cp apps/web/.dev.vars.example apps/web/.dev.vars
```

Replace the example `WISP_ENCRYPTION_KEY_V1` with a 32-byte base64 key:

```sh
openssl rand -base64 32
```

Then apply local migrations and start Next:

```sh
pnpm db:migrate:local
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
pnpm format
```

`pnpm test:e2e` launches the browser workflow against local D1. Playwright
applies migrations before starting the development server. The Cloudflare
Worker build can be verified with:

```sh
pnpm --filter @wisp/web build:worker
pnpm cf:preview
pnpm cf:deploy:preview
```

## Cloudflare deployment

Create a D1 database named `wisp-db`, set its actual database ID in
`apps/web/wrangler.jsonc`, configure the production `WISP_BASE_URL`, and add
the Worker secret `WISP_ENCRYPTION_KEY_V1`. Apply schema updates with
`pnpm db:migrate:remote` and deploy with `pnpm cf:deploy`.

GitHub Actions deployment requires `CLOUDFLARE_API_TOKEN`,
`CLOUDFLARE_ACCOUNT_ID`, and `WISP_ENCRYPTION_KEY_V1` secrets plus a
`WISP_PRODUCTION_URL` repository variable. See
[docs/deployment.md](docs/deployment.md) for initial setup and rollback
considerations.

Cloudflare free-tier limits apply; usage is not unlimited. Domain registration
and renewal are separate costs.

## Security

See [docs/security.md](docs/security.md) for token, encryption, password,
browser handling, request limits, and key management details.
