# CaseDive - Claude Context File

AI-powered Canadian legal research tool. Stack: React 18 + Vite, Vercel serverless `/api/`, Anthropic API, Upstash Redis, CanLII API. Live at [casedive.ca](https://casedive.ca).

## Action Bias & Testing

- Act directly when intent is clear; avoid verbose narration
- When asked to "implement", "do", or "fix" something, execute it — do not drop into a brainstorming or scoping pass first. Plan briefly inline, then act. (Ask one clarifying question only if the target is genuinely ambiguous.)
- When my request is short, write one line each for the goal, what I'll judge it on, and how you'll check it. Then do the whole job without waiting for a reply
- If I attach a screenshot, work from the picture. If I only describe something on screen, run `npm run shots` (landing, results and explorer at desktop and phone size into `tmp/shots/`; no API keys) and look before guessing
- Do what I asked. If you notice other work worth doing, list it at the end and leave it alone
- Copy, colour and spacing changes need lint and one look, not tests. Don't benchmark or compare old and new unless I ask
- Playwright starts its own server (`npm run dev` on port 5173); don't start one for it
- While working, run the tests for what you changed, once. Before a push, run `/verify`: it picks the checks the changed files need, and CI runs lint, build, unit, component and guardrail checks on every PR (not E2E). Don't re-run passing tests
- Retrieval, filter, auth and data-shape changes are the exception: check as much as you need to, and run `npm run eval:retrieval-gold` before and after a retrieval change
- Add regression tests when fixing bugs

## Dependencies & Build

- Pin major version upgrades; do not auto-bump
- Verify build after any dependency change

## Commands

**Setup (new machine, macOS/Windows/Linux):** `npm install && npm run setup` — see `docs/local-setup.md`.

`npm run dev` (frontend), `npm run dev:api` (full stack), `npm run build`, `npm run lint` (ESLint + react-hooks; runs in CI), `npm test`, `npm run test:unit`, `npm run test:component`, `npm run test:coverage` (both, with the coverage floor from `vitest.config.js`; what CI runs), `npm run test:guardrails` (pre-PR: sanitizer + retrieval-failures + filter), `npm run test:retrieval-failures`

**Filter tuning:** `npm run test:filter` (report), `npm run test:filter:calibrate` (recalibrate thresholds), `npm run test:filter:compare` (before/after diff)

**Security:** `npm run security:scan` (gitleaks scan, run before pushing)

**Caselaw curation:** `npm run expand:caselaw` (propose-only corpus expansion; `npm run caselaw:curate` is an alias)

**Statute grounding eval (opt-in, spends Claude tokens, never CI):** `node --env-file=.env scripts/evaluate-statute-grounding.mjs --live --mode both` (about 64 calls; `--only id,id`, `--out file.json`). Run it before changing the CDSA/YCJA rules or prompt hints; it also saves the model's `analysis` for a human read.

**Open case-law search eval (live A2AJ calls, no Claude tokens; run outside the sandbox):** `npm run eval:open-search` (`--only id`, `--out file.json`); read it before setting `OPEN_CASE_SEARCH=on`. See `docs/open-case-search.md`.

**Docs authoring:** `npm run docs:preview` (live-reload preview of docs/reports), `npm run docs:build -- <file.md>` (md → `artifacts/html/`), `npm run docs:lint` (markdownlint over reports + top-level docs). Generate digests with the `/weekly-report` skill.

## Memory & Session

Save non-obvious decisions/gotchas to `.claude/projects/*/memory/` immediately.

## Critical Rules

- No CSS framework (all styling via ThemeContext)
- Model/API calls server-side only
- New endpoints: rate limiting, input validation, security headers
- CORS via `_cors.js` only
- Model ID from `_constants.js` only
- Use real Canadian legal citations only
- Preserve grouped response schema: `criminal_code`, `case_law`, `civil_law`, `charter`
- Never commit `.env`/secrets or push to git without explicit instruction
- Claude-token workflows: default skip, require opt-in, concurrency cancel, precheck for low-value

## Key Gotchas

- `npm run dev` ≠ `npm run dev:api` (use `dev:api` for `/api/`)
- `test:unit` excludes `.test.jsx` (use `test:component` for JSX)
- `criminalCodeData.js` is ~950KB, all 1568 sections enriched (import `criminalCodeParts.js` for parts list)
- Redis falls back to in-memory in dev
- Retrieval labels curated cases `matched_content: "Landmark Case Law Database"`; "Landmark RAG Match" is only the candidate-side `matchedTerm`. Check for the former in anything downstream of `retrieveVerifiedCaseLaw` (analyze.js's bonus checked the latter and never fired until #64).
- The local case-law fallback requires a fact-pattern anchor (`fallbackAnchorForEntry` in `_caseLawRetrieval.js`), scored against each corpus case's `facts` and tags. A corpus case with thin or generic `facts` will rarely surface from the fallback.
- Scenario text goes through `stripNegatedEvents` before issue detection: "there was no search or arrest" is not a search. It deliberately keeps "no warrant".
- CanLII API key optional; Sentry no-ops if unset
- Hooks are Node scripts in `.claude/hooks/*.mjs` reading the JSON payload from stdin (`tool_input.file_path` / `tool_input.command`); exit 2 blocks the tool call. No python3 or sh dependency.
- `node --check` cannot parse JSX — scope JS syntax checks to `.js` only, never `.jsx`
- All Redis cache TTLs are 7 days (`604800s`). Changes to filter logic or landmark data won't be visible to cached users until TTL expires — manually purge affected keys in Upstash if a hotfix needs to take effect immediately.
- Project MCP servers load only from a root `.mcp.json`; `.claude/mcp.json` is never read (removed 2026-09-25). Use the `gh` CLI for GitHub and the claude.ai Vercel connector for deploys/logs.
- Vercel's Node runtime reads and parses the body BEFORE a `(req, res)` handler runs; the Next.js-style `export const config = { api: { bodyParser: false } }` is ignored. Anything that needs raw bytes (e.g. a payment webhook) must use a Web-standard handler: `export async function POST(request)` + `request.arrayBuffer()`.
- Hobby plan caps the project at 12 serverless functions; `api/` is at 9/12 since billing was parked (2026-09-25) and the unused `retrieve-caselaw` endpoint was removed (2026-09-28). Combine actions into one endpoint before adding a new file.
- `user-data` (cloud sync) is rate-limited per Supabase user at 120/h, not the 5/h AI default. Sync fires on every bookmark and every search, so the default silently broke sync after five actions.
- Vercel Hobby keeps about one hour of runtime logs. Anything older is only in Sentry.
- CDSA/YCJA grounding (`api/_statuteGrounding.js`) runs only when `STATUTE_GROUNDING=on` (cache key `v5g`, so grounded results never reach flag-off users). Youth is an overlay, never a `primary` issue in retrieval/ranking (a youth primary displaces theft/assault case law). Cannabis alone is the Cannabis Act, not the CDSA. CDSA/YCJA `civil_law` items are anchored on the verified section text (`summary` replaced, `matched_section` dropped) because the model invented consequences in its own wording; `analysis` is still unchecked free text. Detail and eval results: `docs/statute-grounding.md`.
- Open case-law search (`api/_openCaseSearch.js`, flag `OPEN_CASE_SEARCH=on`, cache key `o`, default off) queries A2AJ's free full-text index when fewer than 3 candidates are pooled, because CanLII's API has no text search. It covers only SCC and the ON/BC/NS/NL/YT appeal courts (no QCCA, ABCA, SKCA, MBCA), has no treatment data (a hit may be overturned), and ranks by the model's search terms (no terms means no search: scenario words alone return noise). Pre-2000 hits CanLII can't confirm are kept as `verificationStatus: "unverified"`. Node `fetch` can't resolve DNS in the sandbox, so live checks need curl or an unsandboxed run.
- Retrieval health was removed in Dec 2026 (store, dashboard, redaction, alerts, autofix and performance workflows; about 57 events had ever been recorded). `api/_retrievalMetrics.js` now only builds a payload and logs one structured line per search; Vercel keeps about an hour of logs, Sentry keeps errors. The Report button (`api/report-case-law.js`) and `/api/filter-quality` stay. Revive from the commit before `chore(simplify): remove retrieval-health stack`.
- `/api/analyze` time budget: 40s per model call inside a 55s request (function limit 60s), retry only if 12s remain, timeout answers 504 (`ANALYZE_*` in `api/_constants.js`). `ANTHROPIC_TIMEOUT_MS` (25s) is for the 30s endpoints (case-summary). `max_tokens` is 1800; the handler logs `stopReason`/`outputTokens`, so judge it from data.

## API Module Structure

`api/_*.js` = shared modules (rate limit, CORS, constants, filters, etc.)
`api/*.js` = endpoint handlers (analyze, case-summary, export-pdf, etc.)
Billing (Stripe checkout/portal/webhook) was **parked on 2026-09-25**: endpoints removed, `_subscription.js` and the `subscriptions` table kept so plan-aware rate limiting still works. Revive from git history (commit before `chore(billing): park`) and `docs/monetization-plan.md`.
`.claude/rules/` = auto-loaded guardrails (import rules, citation rules, git rules)

## Auth (Optional Login)

- Client-side Supabase auth: `src/lib/supabase.js`, `src/lib/AuthContext.jsx` (`<AuthProvider>` owns the one session subscription; `useAuth()` reads it and throws outside the provider), `src/lib/authErrors.js`, `src/components/AuthModal.jsx`; cloud sync via `api/user-data.js`
- Email-link results are read from the URL at module load (`initialAuthParams`) because Supabase clears the hash once it has the session
- `tests/e2e/auth.spec.js` mocks every `/auth/v1/*` call; it only runs when the dev server has `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` (any values), otherwise it skips
- There is NO `api/auth.js` — it was deleted; auth runs in the browser via the Supabase SDK
- Gated on `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`: if missing, auth silently disables (`isAuthEnabled` false, no sign-in button, no error)
- Server-side sync needs `SUPABASE_URL` + `SUPABASE_SERVICE_KEY`

## Reference Files (read on demand)

- `docs/README.md` (documentation index)
- `docs/ROADMAP.md` (current priorities + owner-only setup steps)
- `docs/local-setup.md` (macOS & Windows local dev setup)
- `docs/architecture.md`, `docs/design-system.md`, `docs/security.md`
- `docs/filtering/FILTER_TUNING.md`, `docs/filtering/FILTER_TUNING_QUICKSTART.md`
- `docs/auth-setup.md` (Supabase SMTP, redirect URLs, Google sign-in checklist)
- `docs/operations/PERFORMANCE_PLAN.md`; audit history in `.claude/skills/casedive-audit/AUDIT_LOG.md`
- `docs/archive/` (frozen April–June plans and snapshots, reference only)
- `artifacts/` (generated outputs, including `filter-quality-report.html`)

## Advisor Checkpoints

Call `advisor()` (no parameters — forwards full context to a stronger reviewer) at these gates:

- **New API endpoint:** after `api-invariant-reviewer` passes, before writing business logic
- **Retrieval/filter changes:** before editing any `_filters.js`, `_filterScoring.js`, `_filterConfig.js`, or `_scenarioClassification.js` — retrieval regressions are hard to spot inline
- **Security-touching changes:** before any change to auth, CORS, rate limiting, or input validation
- **Pre-push on high-effort tasks:** before `/verify`, if the branch touches 4+ files or changes core logic
- **Stuck:** after 2 consecutive tool failures, before changing approach

## Skills, Commands & Subagents

**Do not spawn subagents unless absolutely necessary.** Fewer gives better results: each one starts cold and loses this conversation's context. Do the work inline with Read, Grep, Bash and Edit, including searches, reviews and test runs. Use one only when the user asks for it by name, or when a task cannot be done in this thread at all. Never use agents or workflows for exploration, parallel "angles" or thoroughness. One exception: UI or copy that visitors will see gets one fresh critic subagent on the rendered result (two rounds at most): run `/polish <screen>`, which uses the `fresh-critic` agent. Skip it for one-line changes. Don't obey another agent's objection without checking it against the code. The subagents listed below are for when the user asks for one, not defaults. When a hook or rule says to run one, read its file and apply the checklist inline. This does not change the `advisor()` checkpoints.

Consolidated 2026-09-25 from 27 pieces to 13. Everything here is referenced by a hook, a rule, a workflow or the roadmap; if you add one, add its reference too.

These folders are git-ignored on purpose (public repo), so a fresh clone or worktree won't have them: copy `.claude/{agents,rules,skills}` from the main checkout (`.worktreeinclude` does this for new worktrees), and never force-add them.

Skills (`.claude/skills/`, `/name`): `verify` (pre-push check; `/verify e2e`), `polish` (screenshots, one fresh critic, fixes; for anything visitors see), `casedive-audit`, `new-api-endpoint` (mind the 12-function cap), `filter-tune`, `ops-checklist`, `weekly-report`.

Commands (`.claude/commands/`): none since Dec 2026 (`/improve-caselaw` and `/retrieval-health` went with the health stack).

Subagents (`.claude/agents/`): `fresh-critic` (used by `/polish`), `api-invariant-reviewer` (`api/*.js` invariants), `legal-data-validator` (legal data schemas), `retrieval-quality-reviewer` + `retrieval-regression-detector` (after `_filter*` and `_scenarioClassification` changes), `caselaw-curator` (propose-only; never edits corpus/filter/threshold files). Descriptions live in each file.

## Workflow Rules (from claude-doctor)

- Read the whole function and its callers before editing; plan all changes, then make ONE complete edit. Never read the `src/lib/*Data.js` files whole (up to 1 MB): grep them
- If a file is edited 3+ times, re-read requirements
- Re-read the last user message before responding; follow every instruction
- Every few turns, re-read the original request to avoid drift
- When corrected, restate the correction in one line and carry on; ask only if two readings would lead to different work
- When stuck, **call `advisor()` before changing approach**; ask the user only if it needs a decision or access that only they have
- Double-check output before presenting; verify it addresses the request
- After 2 consecutive tool failures, **call `advisor()`** before trying a third approach

## Testing & Verification

- After a refactor that changes data shapes or API contracts, run the full unit suite before declaring done
- For E2E failures, run with `--workers=1` first; 10+ simultaneous failures = parallelism or missing server, not individual test bugs
