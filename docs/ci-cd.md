# CI/CD

Wisp uses GitHub Actions for verification and a Vercel Deploy Hook for
controlled production deployments. The Vercel project root is `apps/web` and
Vercel builds the deployed commit from the monorepo workspace.

## Pipeline

`.github/workflows/ci.yml` is the repository's only Actions workflow file. It
runs for pull requests targeting `main` and pushes to `main`. Its `quality`
job runs formatting, lint, type, documentation, comment, line-length,
complexity, duplication, architecture, and Knip checks. The `tests` job runs
unit and PostgreSQL-backed integration tests. Separate `build` and `e2e` jobs
build production output and exercise the browser lifecycle suite against
`next start`. The e2e job provisions its own isolated PostgreSQL service.

Code scanning uses GitHub's managed CodeQL default setup for
JavaScript/TypeScript. It is configured in repository settings and does not
add a workflow file to the repository.

The final `ci-gate` job depends on all four required jobs and runs even when a
dependency fails or is skipped; it succeeds only when every result is
`success`. It adds a job-status summary to the workflow run. Configure the
required branch-protection status check as
**`ci-gate`** in the **CI** workflow (GitHub may display it as `CI / ci-gate`).
Do not require the individual jobs instead of this aggregate gate.

The `deploy-production` job in the same workflow depends directly on
`ci-gate`. It explicitly checks that the event is a `push` to this
repository's `main`, that the gate succeeded, and that the checked-out SHA
matches the workflow commit. It also checks that `main` has not advanced
before triggering the deploy hook. A serialized `wisp-production`
concurrency group prevents overlapping production deployments. CI runs for
`main` pushes are not canceled while deployment may be in progress; obsolete
pull-request runs can be canceled.

The deploy applies Drizzle migrations with the GitHub production
`DATABASE_URL` secret, then sends a `POST` to the Vercel Deploy Hook stored in
`VERCEL_DEPLOY_HOOK_URL`. The hook builds the latest `main` commit on Vercel
and promotes it to production. The workflow waits for the public
`/api/v1/version` endpoint to report the verified commit before running smoke
tests, so a stale deployment cannot pass verification. The hook is tied to
the `main` branch in Vercel, and `apps/web/vercel.json` disables automatic Git
deployments so only this workflow can deploy. Each successful CI-gated push
triggers one hook deployment. A same-commit workflow rerun reuses the previous
successful deployment and reruns smoke tests without triggering another hook
request.

The app build uses `next build --webpack`: the default Turbopack output
includes an inline bootstrap script that is blocked by Wisp's nonce-only
production CSP.

## Production smoke tests

The separate `apps/web/playwright.smoke.config.ts` has no local web server and
requires `PLAYWRIGHT_BASE_URL`. Its smoke suite checks:

- The homepage, primary heading, navigation to revocation, and first-party
  document/script/style asset responses.
- Browser console and page errors, plus essential failed network requests.
- The database-backed `/api/v1/health` endpoint.
- Creating a unique synthetic secret with the shortest five-minute expiry,
  revealing it once, and confirming a second reveal returns `404`.

The secret is created and revealed with Node's `fetch`, not through the
browser context, so access tokens are not recorded in Playwright traces. The
secret is consumed on success and expires naturally if a test stops early.
Playwright HTML reports and traces are uploaded for failed runs and retained
for seven days. A failed smoke test fails the deployment workflow even though
the Vercel deployment may already be live; the workflow summary identifies
the URL and reports the failed verification. There is no automatic rollback
or blind redeploy.

## GitHub setup

Create a GitHub Actions environment named **`production`** and put these
environment secrets in it:

| Secret                   | Purpose                                        |
| ------------------------ | ---------------------------------------------- |
| `VERCEL_DEPLOY_HOOK_URL` | Vercel Deploy Hook URL for the `main` branch   |
| `DATABASE_URL`           | Production database URL for Drizzle migrations |

The deploy job has only `actions: read` and `contents: read`; production
access is limited to the environment secrets. Treat the deploy hook URL as a
credential and rotate it if it leaks.

Protect `main` with a ruleset or branch-protection rule:

- Require pull requests. This repository uses zero required approvals while it
  has a single maintainer; add approvals when the maintainer group grows.
- Require the `ci-gate` check from `CI`, keep branches up to date, and require
  conversation resolution.
- Require linear history, and block force pushes and branch deletion.
- Restrict the `production` environment to `main`. Add required reviewers if
  the repository plan supports environment approvals.
- Protect release tags from deletion and non-fast-forward updates.

The workflow files cannot enable these repository settings. Confirm them in
GitHub Settings before relying on this pipeline as a merge/deployment gate.

## Vercel setup

Configure the Vercel project with the `apps/web` root directory, pnpm, and
the production runtime variables documented in [deployment.md](deployment.md).
Create a Deploy Hook for the `main` branch in the project's Git settings and
store its URL as the `VERCEL_DEPLOY_HOOK_URL` GitHub environment secret. Set
the `DATABASE_URL` GitHub Actions environment secret to the same production
database URL used by the application so the gated deployment job can apply
migrations before triggering the hook. Keep it synchronized with the Vercel
runtime variable. Keep Vercel system environment variables enabled so
`/api/v1/version` can report `VERCEL_GIT_COMMIT_SHA` to the workflow.

`apps/web/vercel.json` sets `git.deploymentEnabled` to `false`, which turns
off automatic deployments for every branch, including `main`, feature
branches, and pull requests. The GitHub repository stays connected, and
environment variables, domains, and project settings are untouched. This
setting only affects Git-triggered builds; Deploy Hook requests still build
the selected branch. Keep the setting in place so a push cannot deploy a
commit before GitHub CI finishes, bypassing the gate and creating duplicate
production deployments. GitHub Actions is the sole production deploy
authority.

To verify the control after this configuration reaches `main`, push a commit
without a workflow deployment and confirm that no new Vercel deployment
appears. The latest production deployment should be the one triggered by the
`deploy-production` job's Deploy Hook request. Removing
`git.deploymentEnabled` re-enables automatic Git deployments.

## Failure investigation

1. If `ci-gate` fails, inspect the failed `quality`, `tests`, `build`, or
   `e2e` job; deployment will not proceed.
2. If the Deploy Hook request or the wait for `/api/v1/version` fails, inspect
   that workflow step and the Vercel project build logs. The hook may have
   created a deployment that failed to build.
3. If smoke tests fail, open the workflow summary for the production URL and
   download `production-smoke-diagnostics` for the HTML report and traces.
   The production deployment may already be live.

GitHub Actions and Vercel settings are external to this repository. This
document describes required manual setup; it does not claim branch
protections, secrets, environment approvals, or Vercel Git settings have
already been configured.
