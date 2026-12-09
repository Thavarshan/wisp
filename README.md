<!-- markdownlint-configure-file { "MD033": false, "MD041": false } -->

<p align="center">
  <img src="docs/assets/wisp-wordmark.png" alt="Wisp" width="180">
</p>

<p align="center">
  Encrypted, one-time secret links that disappear after they are opened.
</p>

<p align="center">
  <a href="https://wisp.thavarshan.com/">Website</a> ·
  <a href="docs/README.md">Documentation</a> ·
  <a href="CONTRIBUTING.md">Contributing</a> ·
  <a href="SECURITY.md">Security</a>
</p>

Wisp is a small, self-hostable Next.js application for sharing sensitive
information through protected links. Content is encrypted before storage, an
access key stays in the URL fragment, and each link can be revealed only once.

<p align="center">
  <img
    src="docs/assets/wisp-desktop.png"
    alt="Creating a secret in Wisp"
    width="430"
  >
  <img
    src="docs/assets/wisp-mobile.png"
    alt="Wisp on a mobile viewport"
    width="230"
  >
</p>

## Highlights

- **One-time reveals.** A conditional delete consumes a secret at most once,
  even when requests arrive concurrently.
- **Expiring links.** Choose an expiration from five minutes to one week.
- **Optional passwords.** Passwords use PBKDF2-HMAC-SHA-256 with a random salt.
- **Encrypted storage.** Secret content uses AES-256-GCM with a unique nonce
  and secret-bound authenticated data.
- **Creator revocation.** A separate revocation token can delete a link early.
- **Fragment-only access keys.** The access token is not sent in the request
  URL; the server stores only its SHA-256 hash.
- **Abuse limits.** PostgreSQL-backed buckets limit create, reveal, and revoke
  requests.
- **Verified delivery.** GitHub Actions runs quality, test, build, and browser
  checks before the CLI-only production deployment.

## How it works

<p align="center">
  <img
    src="docs/assets/wisp-architecture.svg"
    alt="Wisp architecture"
    width="900"
  >
</p>

The repository is a pnpm/Turborepo workspace:

- `apps/web`: Next.js Pages Router UI and versioned API routes.
- `packages/ui`: shared React primitives.
- `packages/database`: Drizzle schema and migrations.
- `packages/contracts`: shared API types.
- `packages/validation`: shared Zod request schemas.
- `packages/typescript-config`: shared TypeScript configuration.

Create requests are validated, encrypted, and stored in PostgreSQL. The share
link contains a 256-bit access token in the fragment. Reveal requests send that
token in the request body; the server compares its hash and atomically deletes
the row before decrypting the content. See
[docs/architecture.md](docs/architecture.md) for the full design.

## Quick start

Requirements: Node.js 20.9 or newer, pnpm 9.15.0, and PostgreSQL.

```sh
git clone https://github.com/Thavarshan/wisp.git
cd wisp
pnpm install
cp apps/web/.env.example apps/web/.env.local
```

Set these values in `apps/web/.env.local`:

- `DATABASE_URL`: PostgreSQL connection string.
- `WISP_BASE_URL`: canonical origin used to build share links.
- `WISP_ENCRYPTION_KEY_V1`: 32-byte base64 key for AES-256-GCM.
- `CRON_SECRET`: bearer token for the cleanup endpoint.

Generate the secrets with `openssl rand -base64 32` and
`openssl rand -hex 32`, then apply the schema and start the app:

```sh
pnpm db:migrate
pnpm dev
```

Open <http://localhost:3000>. The API documentation is in
[docs/api.md](docs/api.md), and the complete development workflow is in
[docs/development.md](docs/development.md).

## Engineering checks

```sh
pnpm check
pnpm check:full
```

`pnpm check` runs formatting, lint, type checks, documentation, architecture,
unused-code, unit and PostgreSQL integration checks, and a production build.
`pnpm check:full` also runs the Playwright browser suite. Integration tests
and browser tests need `WISP_TEST_DATABASE_URL` pointing to a dedicated test
database; browser tests also need Playwright Chromium.

The single GitHub Actions workflow is
[`.github/workflows/ci.yml`](.github/workflows/ci.yml). It runs quality,
tests, build, and browser jobs, then requires all four through `ci-gate`.
Deployment only starts for a `main` push after the gate succeeds.

## Deployment

Wisp is deployed on Vercel with a Neon PostgreSQL database. The Vercel project
root is `apps/web`. Production deployments are triggered by a Vercel Deploy
Hook from GitHub Actions, not by Git integration. `apps/web/vercel.json`
disables Vercel Git deployments so an unverified commit cannot bypass
`ci-gate`.

See [docs/deployment.md](docs/deployment.md) for environment setup and
[docs/ci-cd.md](docs/ci-cd.md) for the pipeline and required GitHub settings.

## Security

The short version:

- Access and revocation tokens are random 256-bit values; only hashes are
  stored.
- Content is encrypted with AES-256-GCM and a key held outside PostgreSQL.
- Passwords use PBKDF2-HMAC-SHA-256 with 600,000 iterations.
- Responses and pages use no-store, CSP, and other defensive headers.
- Rate limits reduce abuse but are not a replacement for platform controls.

Read [docs/security.md](docs/security.md) for the threat model and handling
details. Report vulnerabilities privately as described in
[SECURITY.md](SECURITY.md); do not open a public issue for a security report.

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) for setup,
branch naming, conventional commit examples, and the pull-request checklist.
Use [GitHub Discussions](https://github.com/Thavarshan/wisp/discussions) for
questions and [issues](https://github.com/Thavarshan/wisp/issues) for
reproducible bugs and scoped proposals.

## Support

See [SUPPORT.md](SUPPORT.md) for the right channel for bugs, questions,
feature ideas, and security reports.

## Changelog and releases

See [CHANGELOG.md](CHANGELOG.md) for notable changes and
[docs/release-process.md](docs/release-process.md) for the release checklist.
Release `2.0.0` is the current Next.js implementation; the `1.0.0` tag is
historical.

## License

MIT. See [LICENSE](LICENSE).

Copyright (c) 2025 Jerome Thayananthajothy.
