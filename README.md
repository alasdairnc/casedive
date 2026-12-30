# CaseDive

AI-powered Canadian legal research tool. Describe a scenario in plain language and
get the relevant Criminal Code sections, Charter rights, civil statutes and
CanLII-verified case law, grouped and cited. Live at [casedive.ca](https://casedive.ca).

Educational tool only, not legal advice.

## How it works

Claude Sonnet 5.6 writes the answer. The case finder has Claude Haiku 5.5 pick
cases from a curated list and read real decisions from
[A2AJ](https://a2aj.ca)'s open index before any case is shown; CanLII confirms
citations. If Sonnet fails, Claude Haiku 4.5 writes the answer instead. All model
calls run server-side. Details: [docs/case-finder.md](docs/case-finder.md) and
[docs/architecture.md](docs/architecture.md).

## Stack

- React 19 + Vite frontend, styled through `ThemeContext` (no CSS framework)
- Vercel serverless functions in `api/` (Anthropic API, CanLII API, A2AJ, Upstash Redis)
- Optional accounts via Supabase (client-side auth, server-side cloud sync)
- Playwright E2E, Vitest unit and component tests

## Getting started

```bash
npm install
cp .env.example .env        # add ANTHROPIC_API_KEY; the rest is optional
                            # set CASE_FINDER=on and STATUTE_GROUNDING=on to match production
npm run security:hooks      # wire the gitleaks pre-commit hook
npm run dev:api             # full stack via `vercel dev` (npm run dev = frontend only)
```

## Common commands

| Command | What it does |
| --- | --- |
| `npm run build` | Production build |
| `npm run test:unit` | Unit tests (`.test.js`) |
| `npm run test:component` | Component tests (`.test.jsx`) |
| `npm test` | Playwright E2E (starts its own dev server) |
| `npm run test:guardrails` | Pre-PR gate: sanitizer, retrieval corpus, filter report |
| `npm run security:scan` | gitleaks scan, run before pushing |

## Documentation

- [Wiki](https://github.com/alasdairnc/casedive/wiki): setup, architecture, API reference, testing
- `CLAUDE.md`: project rules and gotchas for AI-assisted work
- `docs/README.md`: documentation index
- `docs/ROADMAP.md`: what is next, owner-only setup steps, the repo hygiene checklist and what shipped recently
- `SECURITY.md`: how to report a vulnerability
