# Release process

Wisp uses Semantic Versioning and a changelog-driven release process. The
repository does not publish workspace packages to a registry, so releases are
Git tags and GitHub releases for the application.

## Versioning

Use `MAJOR.MINOR.PATCH` for tags, matching the existing `1.0.0` tag.

- `MAJOR` for incompatible behavior or deployment changes.
- `MINOR` for backward-compatible features.
- `PATCH` for backward-compatible fixes and documentation corrections.

The `2.0.0` release is the first release of the current Next.js
implementation. The `1.0.0` tag is historical; do not rewrite or move it.
Future tags should point to the exact commit that passed the release checks.

## Prepare a release

- Confirm `main` is green in the CI workflow and production smoke tests pass.
- Move the `Unreleased` notes in [CHANGELOG.md](../CHANGELOG.md) into a new
  version section with the release date.
- Add any missing user-facing, security, or deployment notes.
- Open a pull request with the changelog update. Merge it after `ci-gate`
  succeeds.
- Tag the merged commit:

```sh
git fetch origin
git switch main
git pull --ff-only
git tag -a X.Y.Z -m "Wisp X.Y.Z"
git push origin X.Y.Z
```

- Create a GitHub release from the tag. Use the changelog section as the
  release body and link the relevant pull requests.
- Confirm the workflow for the tagged commit succeeded and the production
  smoke test passed. A tag push does not create a second deployment path.

## Release checklist

- [ ] Changelog version and date are correct.
- [ ] `pnpm check` and, for UI changes, `pnpm check:full` pass.
- [ ] `ci-gate` passed on the release commit.
- [ ] Production deployment and smoke tests passed.
- [ ] GitHub release notes match the changelog.
- [ ] Tag protection is active; the tag was not moved or deleted.

## Hotfixes

Create a focused `fix/` branch from `main`, add a regression test, and open a
pull request. After merge and a successful `ci-gate`, tag the patch release and
publish an advisory when the fix addresses a security report. Do not bypass
the required checks for a hotfix.
