# Cloudflare deployment

Wisp uses `@opennextjs/cloudflare` with the Next.js Pages Router, Wrangler, and
D1. OpenNext documents Pages Router support and runtime bindings; vinext was
evaluated but is currently under active development and describes itself as
not a drop-in replacement for every production workload.

## Initial setup

1. Create a Cloudflare D1 database named `wisp-db`.
2. Replace the placeholder `database_id` in
   `apps/web/wrangler.jsonc` with the created database ID.
   Configure separate database IDs and canonical origins for the `preview`
   and `production` environments.
3. Configure `WISP_BASE_URL` for the canonical production origin.
4. Generate a 32-byte key with `openssl rand -base64 32` and set it as Worker
   secret `WISP_ENCRYPTION_KEY_V1` in both preview and production environments.
   Keep it outside source control.
5. Apply migrations with `pnpm db:migrate:remote`; for preview use
   `pnpm --filter @wisp/web db:migrate:preview`.

The Worker runs an hourly scheduled cleanup for expired secrets and old
rate-limit buckets. Expiration is still checked synchronously on every secret
operation, so cleanup timing does not affect whether a secret can be revealed.

The `database_id` and production origin in the committed Wrangler config are
placeholders. No Cloudflare account or database credentials are included.

## Local development

```sh
pnpm install
cp apps/web/.dev.vars.example apps/web/.dev.vars
```

Replace the example encryption value with output from `openssl rand -base64
32`, then run:

```sh
pnpm db:migrate:local
pnpm dev
```

The application is at `http://localhost:3000`. To run browser tests, use
`pnpm test:e2e`; Playwright applies local D1 migrations before starting Next.

## Build, preview, and deploy

```sh
pnpm build
pnpm --filter @wisp/web build:worker
pnpm cf:preview
pnpm cf:deploy:preview
pnpm cf:deploy
```

Production deployment needs a configured D1 ID, Cloudflare account, API
token, Worker encryption secret, and canonical base URL. GitHub Actions uses
`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`,
`WISP_ENCRYPTION_KEY_V1`, and the repository variable
`WISP_PRODUCTION_URL`. The deployment workflow applies reviewed migrations
before deployment and checks `/api/v1/health` afterward.

Preview deployments use `pnpm cf:deploy:preview` after configuring the
preview D1 database and Worker secret.

Cloudflare free-tier limits apply to Worker CPU, requests, and D1 storage and
queries. PBKDF2 work must be measured in the deployed runtime. Domain
registration and renewal are separate costs. No successful production deploy
is implied by a local build.
