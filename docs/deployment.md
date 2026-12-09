# Vercel deployment

Wisp runs as a standard Next.js Pages Router application on Vercel. Neon
Postgres provides persistence, and Vercel Cron invokes the scheduled cleanup
API Route.

## Initial setup

1. Import the GitHub repository into Vercel and set the project root directory
   to `apps/web`. Use the Next.js framework preset and pnpm.
2. Connect a Neon Postgres database through the Vercel Marketplace. Set
   `DATABASE_URL` to the pooled connection string in Production, Preview, and
   Development as appropriate. Use a separate Neon branch for previews.
3. Generate an encryption key with `openssl rand -base64 32`. Set
   `WISP_ENCRYPTION_KEY_V1` in Vercel's environment settings and keep the same
   key for every deployment that serves records encrypted with it.
4. Set `WISP_BASE_URL` to the canonical origin for each environment.
5. Set `CRON_SECRET` to a high-entropy secret. Vercel sends it as a Bearer
   token when invoking `/api/cron/cleanup`.
6. Deploy through GitHub Actions. After the CI gate passes, the workflow
   applies Drizzle migrations using the production `DATABASE_URL` secret, then
   triggers a Vercel Deploy Hook for the `main` branch. Vercel builds and
   promotes the commit; the workflow waits for `/api/v1/version` before smoke
   testing. The Vercel configuration schedules cleanup once daily at 00:00
   UTC, which is compatible with Vercel Hobby. It also sets
   `git.deploymentEnabled` to `false` so Git pushes never create automatic
   deployments; the deploy hook triggered by GitHub Actions is the only
   production path.

Do not use the example local encryption key in a deployed environment. Keep
Production and Preview database URLs separate to prevent preview deployments
from mutating production data.

## Local development and migrations

```sh
pnpm install
cp apps/web/.env.example apps/web/.env.local
```

Set `DATABASE_URL` to a local PostgreSQL database, then generate values for
`WISP_ENCRYPTION_KEY_V1` and `CRON_SECRET` using the commands in
`apps/web/.env.example`. The complete local workflow is in
[development.md](development.md). Apply the schema and start Next:

```sh
pnpm db:migrate
pnpm dev
```

Generate a migration after changing the Drizzle schema with `pnpm db:generate`.
Review the generated SQL before applying it. `pnpm test:e2e` uses the database
configured by `DATABASE_URL`; CI provisions a disposable PostgreSQL service.

## CI and deployment behavior

The GitHub Actions pipeline runs the required checks before it triggers a
production deployment through a Vercel Deploy Hook. Configure the GitHub
secrets and production environment described in [CI/CD](ci-cd.md).
`apps/web/vercel.json` disables automatic Git deployments for all branches, so
an unverified commit cannot deploy early and the pipeline remains the only
production deploy authority.
