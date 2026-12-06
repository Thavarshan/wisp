# CI/CD

Wisp uses GitHub Actions for verification and Vercel CLI for controlled
production deployments. The Vercel project root is `apps/web`; CLI builds run
from the monorepo root so pnpm can resolve workspace packages.

## Pipeline

`.github/workflows/ci.yml` runs for pull requests targeting `main` and pushes
to `main`. The `quality` job runs `pnpm format:check`, `pnpm lint`,
`pnpm typecheck`, and `pnpm test`. In parallel, `build-and-e2e` starts an
isolated PostgreSQL service and runs `pnpm test:e2e`; that root command
migrates the test database, runs the production `pnpm build`, and executes the
existing Playwright lifecycle suite against `next start`.

The final job is named `ci-gate`. It depends on both required jobs and runs
even when either fails or is skipped; it succeeds only when both report
`success`. Configure the required branch-protection status check as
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
settings, `vercel env run` applies Drizzle migrations using the linked
production environment, `vercel build --prod` creates `.vercel/output` from
the exact verified commit, and `vercel deploy --prebuilt --prod` deploys that
output. Migrations run separately from the Vercel build so they receive the
production database credentials without coupling schema changes to build
execution. The deployment URL comes from the CLI's JSON response and is passed
as `PLAYWRIGHT_BASE_URL` to the post-deploy smoke suite. The prebuilt flow is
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

The deploy job has `contents: read`, `deployments: write`, and
`actions: write`. The last permission lets it store the non-secret
`WISP_LAST_PRODUCTION_DEPLOYMENT` environment variable as
`<verified-commit-sha>|<deployment-url>` for idempotency. If a deployment
attempt is interrupted after the production build, its `pending` record
blocks a duplicate. Inspect Vercel before manually clearing that variable.
When the same commit is triggered again after a completed deployment, the
workflow reruns smoke tests against the recorded URL without deploying again.

Protect `main` with a ruleset or branch-protection rule:

- Require pull requests and at least one approval where practical.
- Require the `ci-gate` check from `CI`; require the branch to be up to date
  if appropriate.
- Block force pushes and branch deletion.
- Restrict the `production` environment to `main`. Add required reviewers if
  the repository plan supports environment approvals.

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

Disable Vercel Git integration's automatic production deployments from
`main`. Otherwise Vercel may deploy a commit before GitHub CI finishes,
bypassing the gate and creating duplicate production deployments. The
workflow uses Vercel CLI directly; GitHub Actions is the production deploy
authority.

## Failure investigation

1. If `ci-gate` fails, inspect the failed `quality` or `build-and-e2e` job;
   the deploy workflow will not proceed.
2. If the Vercel build or deployment fails, inspect that workflow step and
   the Vercel project build logs. A deployment is not reported as successful
   until smoke tests pass.
3. If smoke tests fail, open the workflow summary for the deployment URL and
   download `production-smoke-diagnostics` for the HTML report and traces.
   The production deployment may already be live.
4. If `WISP_LAST_PRODUCTION_DEPLOYMENT` ends in `|pending`, inspect the Vercel
   deployment list for that commit before clearing the variable or attempting
   another deployment.

GitHub Actions and Vercel settings are external to this repository. This
document describes required manual setup; it does not claim branch
protections, secrets, environment approvals, or Vercel Git settings have
already been configured.
