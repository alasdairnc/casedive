---
name: verify
description: The pre-push check, scoped to what changed. Docs-only changes get docs lint and a secret scan; code changes add tests, build and the guardrails/E2E that the touched files call for. Run before any commit you intend to push.
---

# /verify

Look at what changed first, then run only the checks that change can break.
CI runs lint, build, unit, component, guardrail and E2E checks on every PR.
There is no pre-push hook, so this is the only check before pushing.

This file is the one skill in git, because cloud sessions start from a fresh
clone. The repo is public: keep private notes out of it.

## Step 0: scope the change

```bash
git diff --name-only origin/main...HEAD; git diff --name-only; git ls-files --others --exclude-standard
```

Classify the union of those files:

- **docs-only**: every file is `*.md`, under `docs/`, `reports/` or `artifacts/`
- **copy-only**: the only code change is visible text. Run the secret scan, lint and any test that contains the old text
- **code**: anything else

Then pick checks from the table.

| Check | Run when |
| --- | --- |
| Secret scan | always |
| Docs lint | any `.md` changed |
| Lint | copy-only (part of `check.sh` for code) |
| `scripts/check.sh` | code |
| Run the app | anything a visitor can see changed |
| Guardrails | `api/_filter*`, `api/_scenarioClassification.js`, `api/_retrievalThresholds.js`, `src/lib/*Data.js`, sanitizer files, or `tests/retrieval*` changed |
| Legal-data validator | `criminalCodeData.js`, `civilLawData.js` or `charterData.js` changed |
| E2E, affected specs | behaviour or layout changed in `src/`, `api/` or `tests/e2e/` |
| E2E, everything | `/verify e2e`, or a change to auth, search or shared layout |

A docs-only change runs just the secret scan and docs lint.

## Checks

1. **Secret scan**

   ```bash
   npm run security:scan
   ```

   Cloud sessions don't have gitleaks. Report it as "couldn't run"; the Secret
   Scan job on the PR covers it.

2. **Docs lint**

   ```bash
   npx markdownlint-cli2 <the changed .md files>
   ```

3. **Lint, build, unit and component tests, retrieval corpus** (no pipe: a pipe
   to `tail` would hide a non-zero exit)

   ```bash
   bash scripts/check.sh
   ```

   Stop here if anything fails. Never run E2E on top of red unit tests.

4. **Run the app** and look at what changed

   ```bash
   npm run shots
   ```

   It starts the site, needs no keys, and saves the landing, results and explorer
   screens at desktop and phone size in `tmp/shots/`. Open the ones you changed.

5. **Guardrails** (result-card sanitizer, retrieval failure corpus, filter report)

   ```bash
   npm run test:guardrails
   ```

   The filter report is a no-op without `CANLII_API_KEY`; that's expected locally.

6. **E2E**, once. Playwright starts its own server, on a port of its own in a git
   worktree. In any other copy of the repo, set `E2E_PORT` to a free port.

   ```bash
   npx playwright test tests/e2e/<affected>.spec.js --project=chromium   # affected specs
   npx playwright test --workers=100%                                    # everything, in a cloud session
   npx playwright test --workers=1                                       # everything, on the Mac
   ```

   Everything takes about 3 minutes in a cloud session. On the Mac, Mobile Safari
   has failed when tests ran in parallel, so it stays at one worker there. That
   can take over 10 minutes: run it in the background, or push and let CI do it.

   In a cloud session, also add `--trace off`. If the pinned Chromium is missing
   there, the config uses the container's own and says so. Mobile Safari has no
   stand-in.

   "Executable doesn't exist" means the browsers need installing:
   `npx playwright install chromium webkit` (ask first, it's a download).
   "Permission denied (1100)" means it has to run outside the sandbox. Either way,
   report E2E as "couldn't run", not as a test failure.

   Add `--project="Mobile Safari"` when the change is about phone layout. Don't
   re-run a pass. Ten or more simultaneous failures means a missing server or
   parallelism, not ten bugs: retry once with `--workers=1`.

7. **Diff review**

   ```bash
   git diff --stat
   ```

   Look for files you didn't mean to touch (lockfile churn, `.env`, generated output).

## Report

Mark checks that didn't apply as `skipped`.

```
VERIFY  (docs-only | copy-only | code)
Secrets      PASS
Docs lint    PASS | skipped
check.sh     PASS | skipped
App          looked at <screens> | skipped | couldn't run
Guardrails   PASS | skipped
E2E          PASS  (n/n) | skipped | couldn't run
Diff         k files

READY | NOT READY
```

## Constraints

- For manual checks that hit `/api/`, use `npm run dev:api`, never `npm run dev`.
- Do not edit tests or source while verifying. Report, then fix as a separate step.
- Do not push. This skill reports; the person decides.
