# Documentation Map

## Start here

- `ROADMAP.md` — Current priorities, owner-only setup steps, the repo hygiene checklist, proposed architecture cleanups and what shipped recently.
- `local-setup.md` — Local dev setup for macOS & Windows (one-command `npm run setup`).
- `auth-setup.md` — Supabase auth checklist: custom SMTP, redirect URLs, Google sign-in.

## Core

- `architecture.md` — System architecture and component boundaries.
- `design-system.md` — UI patterns, tokens, and design conventions, and how to take pictures of the UI or have it reviewed with real answers.
- `statute-grounding.md` — CDSA/YCJA in the analysis pipeline (`STATUTE_GROUNDING`, on in production): how it works, what is verified, and the live eval.
- `case-finder.md` — How CaseDive finds accurate, relevant cases (`CASE_FINDER`, on in production): the models, how a search works, the courts' terms, the evaluation and what's left to fix.
- `open-case-search.md` — A2AJ full-text case-law search for scenarios the corpus and model miss: how it works, coverage limits (no QCCA), the live eval, and the checklist before turning `OPEN_CASE_SEARCH` on.
- `model-upgrade-plan.md` — Why Haiku 5.5 was tried and reverted (token use, retrieval hit rate), the gate any model change must pass, and the routes to a better model.
- `retrieval-evaluation.md` — How case-law retrieval is measured: the gold-labelled eval (`npm run eval:retrieval-gold`), the failure set and the filter gate, and what each can and cannot tell you.
- `session-failure-evals.md` — The failures that kept coming up in past sessions, how often, and the two evals built from them: retrieval cases and agent task prompts.
- `adr/` — Architecture decision records: why the function cap, parked billing and the desktop layout are the way they are.

## Archive (frozen, reference only)

- `archive/superpowers/` — Agent workflow plans from April–June 2026.

## Generated

- `../artifacts/` — Generated reports and run outputs (for example `filter-quality-report.html`). Git-ignored except where noted.

## Authoring docs & reports

- **Preview:** `npm run docs:preview` — serves `docs/`, `reports/`, `artifacts/` with live reload.
- **Build:** `npm run docs:build -- <file.md>` — standalone HTML into `artifacts/html/`.
- **Lint:** `npm run docs:lint` — markdownlint over `reports/**` and the top-level `docs/*.md`, except the two parked billing docs. Also runs on staged `.md` in pre-commit. Archived and generated files are excluded on purpose.
- **Digest:** the `/weekly-report` skill writes a project digest when asked. It no longer runs on a schedule.
