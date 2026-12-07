# Security policy

Wisp handles sensitive content, so security reports are taken seriously.
Please do not disclose a suspected vulnerability in a public issue, pull
request, discussion, or social post before a fix is available.

## Supported versions

Security fixes are applied to the `main` branch. No maintained release
branches are currently published. The historical `1.0.0` release predates the
current Next.js implementation and is not supported.

## Reporting a vulnerability

Use GitHub's private vulnerability reporting form:

<https://github.com/Thavarshan/wisp/security/advisories/new>

If the form is unavailable, contact the maintainer through GitHub at
[@Thavarshan](https://github.com/Thavarshan) and ask for a private channel.
Do not include the vulnerability details in a public message.

Include as much of the following as you can:

- A clear description of the issue and its impact.
- The affected route, component, or commit.
- Reproduction steps or a minimal proof of concept.
- Relevant logs or screenshots with secrets and personal data removed.
- Any suggested mitigation or fix.

Never send real access tokens, revocation tokens, passwords, encryption keys,
database URLs, or user content. Use synthetic test data.

## Scope

In scope:

- Secret creation, reveal, revocation, and expiration behavior.
- Token generation, hashing, storage, and comparison.
- Content encryption, password hashing, and key handling.
- API validation, rate limiting, error handling, and cache headers.
- Browser handling of fragments, storage, and sensitive DOM state.
- Security header, CSP, and deployment configuration in this repository.
- Dependency or supply-chain issues in code used by this repository.

Out of scope:

- Issues that require access to a user's device or already-compromised account.
- Social engineering, spam, or physical attacks.
- Denial-of-service traffic that is not a specific application flaw.
- Vulnerabilities in GitHub, Vercel, Neon, or another hosting provider.
- Reports that only describe missing best practices without a demonstrated
  impact.

## What to expect

The maintainer will review the report, ask for clarification when needed, and
work on a fix and disclosure plan. Response times are best effort; no response
or bounty is guaranteed. Please allow reasonable time for a fix before public
disclosure. Credit can be included in the advisory if you want it.

## Repository safeguards

GitHub secret scanning and push protection are enabled for this repository.
Code scanning uses GitHub's managed CodeQL default setup. Private
vulnerability reporting is the preferred intake channel. Application security
details, including token and encryption behavior, are documented in
[docs/security.md](docs/security.md).
