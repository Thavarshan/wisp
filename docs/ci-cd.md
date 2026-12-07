# CI/CD

Wisp uses GitHub Actions for verification and Vercel CLI for controlled
production deployments. The Vercel project root is `apps/web`; CLI builds run
from the monorepo root so pnpm can resolve workspace packages.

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
before the Vercel build and again before deployment. A serialized
`wisp-production` concurrency group prevents overlapping production
deployments and replaces obsolete queued deployments. CI runs for `main`
pushes are not canceled while deployment may be in progress; obsolete
pull-request runs can be canceled.

The deploy uses pinned Vercel CLI `68.6.0`: `vercel pull` downloads production
settings, the GitHub production `DATABASE_URL` secret applies Drizzle
migrations, `vercel build --prod` creates `.vercel/output` from the exact
verified commit, and `vercel deploy --prebuilt --prod` deploys that output.
Migrations run separately from the Vercel build so they receive production
database credentials without coupling schema changes to build execution. The
CLI's deployment URL is recorded for diagnostics. Smoke tests use the public
canonical production origin, `https://wisp.thavarshan.com`, because
Vercel-protected deployment-specific URLs require authentication. Each
successful CI-gated push deploys the verified commit. A same-commit workflow
rerun detects a previous successful deploy and reruns smoke tests without
creating a duplicate deployment. The prebuilt flow is
appropriate because Wisp uses its explicit runtime variables rather than
Vercel system variables during its build. The app build uses `next build
--webpack`: the default Turbopack output includes an inline bootstrap script
that is blocked by Wisp's nonce-only production CSP.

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

| Secret              | Purpose                                        |
| ------------------- | ---------------------------------------------- |
| `VERCEL_TOKEN`      | Vercel CLI authentication token                |
| `VERCEL_ORG_ID`     | Vercel organization/team ID                    |
| `VERCEL_PROJECT_ID` | Vercel project ID for `apps/web`               |
| `DATABASE_URL`      | Production database URL for Drizzle migrations |

The deploy job has only `actions: read` and `contents: read`; production
access is limited to the environment secrets and the Vercel token.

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
The CLI uses the environment secrets above and the root `pnpm-lock.yaml`. Set
the `DATABASE_URL` GitHub Actions environment secret to the same production
database URL used by the application so the gated deployment job can apply
migrations before building. Keep it synchronized with the Vercel runtime
variable.

`apps/web/vercel.json` sets `git.deploymentEnabled` to `false`, which turns
off automatic deployments for every branch, including `main`, feature
branches, and pull requests. The GitHub repository stays connected, and
environment variables, domains, and project settings are untouched. This
setting only affects Git-triggered builds; it does not affect the `vercel
build` and `vercel deploy --prebuilt` commands the workflow runs with a token.
Keep the setting in place so Vercel cannot deploy a commit before GitHub CI
finishes, bypassing the gate and creating duplicate production deployments.
GitHub Actions is the sole production deploy authority.

To verify the control after this configuration reaches `main`, push a commit
without a workflow deployment and confirm that no new Vercel deployment
appears. The latest production deployment should remain the one created by
the `deploy-production` job with source `cli`, not a new Git-sourced
deployment. Removing `git.deploymentEnabled` re-enables automatic Git
deployments.

## Failure investigation

1. If `ci-gate` fails, inspect the failed `quality`, `tests`, `build`, or
   `e2e` job; deployment will not proceed.
2. If the Vercel build or deployment fails, inspect that workflow step and
   the Vercel project build logs. A deployment is not reported as successful
   until smoke tests pass.
3. If smoke tests fail, open the workflow summary for the deployment URL and
   download `production-smoke-diagnostics` for the HTML report and traces.
   The production deployment may already be live.

GitHub Actions and Vercel settings are external to this repository. This
document describes required manual setup; it does not claim branch
protections, secrets, environment approvals, or Vercel Git settings have
already been configured.
