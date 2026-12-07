# Changelog

All notable changes to Wisp are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and releases use
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.0] - 2026-12-07

### Added

- GitHub Actions quality, test, build, and browser jobs with a `ci-gate`.
- CLI-only production delivery with migration, Vercel build, and smoke tests.
- Repository documentation, community health files, issue forms, and this
  changelog.
- Project screenshots and an architecture diagram.

### Changed

- Rebuilt the application as a Next.js and TypeScript pnpm/Turborepo
  workspace backed by PostgreSQL and Drizzle.
- Expanded local engineering checks for documentation, comments, line length,
  complexity, duplication, architecture, and unused code.
- Disabled Vercel Git deployments so the gated CLI deployment is the only
  production path.

### Security

- Encrypt secret content with AES-256-GCM and a versioned external key.
- Store only SHA-256 hashes of access and revocation tokens.
- Hash optional passwords with PBKDF2-HMAC-SHA-256 and a random salt.
- Add no-store responses, CSP nonces, defensive headers, and app-level rate
  limits.

## [1.0.0] - 2025-03-08

Initial public release of the Laravel/PHP implementation. The current Next.js
application is tracked under `Unreleased`; the historical release notes remain
available on GitHub.

[Unreleased]: https://github.com/Thavarshan/wisp/compare/2.0.0...HEAD
[2.0.0]: https://github.com/Thavarshan/wisp/compare/1.0.0...2.0.0
[1.0.0]: https://github.com/Thavarshan/wisp/releases/tag/1.0.0
