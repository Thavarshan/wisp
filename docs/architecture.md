# Architecture

See [the architecture diagram](assets/wisp-architecture.svg) for the request
and deployment paths.

Wisp is a pnpm/Turborepo workspace with a Vercel-deployed Next.js application
in `apps/web`. `packages/ui` (`@wisp/ui`) owns generic shadcn/ui-style React
primitives. `packages/database`, `packages/contracts`, `packages/validation`,
and `packages/typescript-config` provide the PostgreSQL schema, API types,
shared Zod schemas, and TypeScript configuration.

The app uses only the Next.js Pages Router:

- `src/pages` contains the home and secret pages, `_app.tsx`, and
  `_document.tsx`.
- `src/pages/api/v1` contains thin Next.js API Routes documented in
  [API](api.md).
- `src/server` contains use cases, cryptography, PostgreSQL access, and HTTP
  error handling.
- `src/pages/api/cron/cleanup.ts` is the authenticated Vercel Cron endpoint.

Create requests are validated in the shared validation package, encrypted
with AES-256-GCM, then inserted through Drizzle into PostgreSQL. The share
token is SHA-256 hashed for the public identifier; the raw bearer token is
carried only in the URL fragment. Reveal validates the token and password
before a conditional `DELETE ... RETURNING` consumes the row. Concurrent
reveals can therefore return the content at most once.

The Node.js runtime uses `postgres` with a one-connection pool per warm
function instance, intended for Neon pooled connection strings. Runtime
configuration comes from standard environment variables. Vercel Cron
periodically removes expired secrets and stale rate-limit buckets. Expiration
is also checked on every secret operation, so cleanup timing does not affect
reveal eligibility.
