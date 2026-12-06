# Architecture

Wisp is a pnpm/Turborepo workspace with a single Cloudflare Workers app in
`apps/web`. `packages/ui` (`@wisp/ui`) owns generic shadcn/ui-style React
primitives. `packages/database`, `packages/contracts`, `packages/validation`,
and `packages/typescript-config` provide database schema, API types, shared
Zod schemas, and TypeScript configuration.

The app uses only the Next.js Pages Router:

- `src/pages` contains the home and secret pages, `_app.tsx`, and
  `_document.tsx`.
- `src/pages/api/v1` contains thin Next.js API Routes.
- `src/server` contains use cases, cryptography, database access, and HTTP
  error handling.

Create requests are validated in the shared validation package, encrypted
with AES-256-GCM, then inserted through Drizzle into D1. The share token is
SHA-256 hashed for the public identifier; the raw bearer token is carried only
in the URL fragment. Reveal validates the token and password before a
conditional `DELETE ... RETURNING` consumes the row. Concurrent reveals can
therefore return the content at most once.

Cloudflare bindings are accessed only in server modules through
`getCloudflareContext`. No database connection pool or Node TCP connection is
used.
