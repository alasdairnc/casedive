# CaseDive Architecture

## Project Structure

```text
casedive/
|- api/                     # 8 endpoints of the Hobby plan's 12; files starting with _ are shared modules
|  |- analyze.js              # POST /api/analyze — main analysis (streams NDJSON to the site)
|  |- case-summary.js         # POST /api/case-summary — structured case summary via Anthropic
|  |- export-pdf.js           # POST /api/export-pdf — branded PDF export (cache key has a layout version)
|  |- filter-quality.js       # GET /api/filter-quality — internal filter dashboard (RETRIEVAL_HEALTH_TOKEN)
|  |- report-case-law.js      # POST /api/report-case-law — the Report button on a case
|  |- status.js               # GET /api/status — health check
|  |- user-data.js            # GET/POST /api/user-data — cloud sync for signed-in users
|  |- verify.js               # POST /api/verify — citation verification (max 10 citations)
|  |- _caseFinder.js          # Case finder: Claude picks, checks and reads case law (CASE_FINDER=on)
|  |- _a2aj.js                # A2AJ open index: find and read decisions; COURTS allowlist
|  |- _anthropic.js           # One Messages API call (used by the case finder)
|  |- _statuteGrounding.js    # CDSA/YCJA grounding for /api/analyze (STATUTE_GROUNDING=on)
|  |- _caseLawRetrieval.js    # Word-matching retrieval: CanLII + local DB verification (finder's fallback)
|  |- _caseLaw*.js            # Its rules: Issues, Domains, CorpusGates, SemanticFilter, Scoring, Fallback, SearchTerms, Selection, Text, Courts
|  |- _retrievalOrchestrator.js # Shared retrieval runner used by endpoints needing verified case law
|  |- _corpusRanker.js        # BM25 ranking of the local corpus (RETRIEVAL_FULLTEXT, stays off)
|  |- _canliiCache.js         # Redis cache around CanLII citation lookups
|  |- _answerStream.js        # Sends /api/analyze sections to the browser as the model writes them
|  |- _analyzeModel.js, _analyzePrompt.js, _analyzeCache.js, _analyzeRanking.js,
|  |  _analyzeFixes.js, _analyzeCaseLaw.js, _analyzeTelemetry.js  # Pieces of /api/analyze
|  |- _modelJson.js           # Reads the JSON object out of a model reply
|  |- _apiCommon.js           # applyStandardApiHeaders() + handleOptionsAndMethod() — import in every endpoint
|  |- _constants.js           # Tunable constants: models, timeouts, TTLs
|  |- _cors.js                # ALLOWED_ORIGINS list + applyCorsHeaders() — CORS source of truth
|  |- _rateLimit.js           # Fixed-window limiter (Redis, in-memory fallback outside production)
|  |- _subscription.js        # Plan resolution and hourly limits (20/h; UNLIMITED_EMAILS 1,000/h)
|  |- _filterConfig.js, _filterScoring.js, _filters.js, _legalConcepts.js,
|  |  _scenarioClassification.js, _textUtils.js  # Retrieval filtering and ranking
|  |- _logging.js, _retrievalMetrics.js, _sentry.js  # Logs (one line per search) and Sentry
|  \- _redisTimeout.js, _caseLawReportStore.js
|- src/
|  |- components/             # Header, FiltersPanel, SearchArea, SearchSummaryBar, StagedLoading,
|  |                          # Results, ResultCard, ChargedHelp, CopyCitationButton, SuggestionLink,
|  |                          # CaseSummaryModal, SearchHistory, BookmarksPanel, CriminalCodeExplorer,
|  |                          # AuthModal, Toast, ErrorMessage, Select, ui/Button
|  |- hooks/                  # useSearchHistory, useBookmarks, useCriminalCodeSearch, useAuth,
|  |                          # useCloudSync, useMediaQuery
|  |- lib/
|  |  |- ThemeContext.jsx     # Theme provider (inline styles, no CSS framework)
|  |  |- themes.js            # The single dark theme (see docs/design-system.md)
|  |  |- constants.js         # Frontend constants
|  |  |- prompts.js           # System prompt builder
|  |  |- canlii.js            # CanLII API client
|  |  |- criminalCodeData.js  # 1568 sections, all enriched (definition or summary) — ~950KB, use criminalCodeParts.js for parts only
|  |  |- civilLawData.js      # 191 entries
|  |  |- charterData.js       # 55 entries
|  |  |- cdsaData.js, ycjaData.js, statutes.js  # CDSA, YCJA and the explorer's statute switcher
|  |  |- statuteSubsections.js  # checked summaries for single CDSA/YCJA subsections (result cards)
|  |  |- landmarkCases.js     # 18 cases: search seeds for the word-matching rules, and
|  |  |                      # held/significance for /api/case-summary (facts and ratio come from caselaw/)
|  |  |- AuthContext.jsx, supabase.js, supabaseClient.js, syncMerge.js  # optional accounts
|  |  |- validateUrl.js
|  |  \- caselaw/             # Curated case list (131) merged via index.js → MASTER_CASE_LAW_DB
|  |- App.jsx, main.jsx, index.css
|- tests/ (e2e/, unit/, live/)
|- scripts/ (evaluate-retrieval-failures, tune-filters, security-probe, Criminal Code merge scripts + shared _criminalCodeDataWriter)
```

## Models and the case finder

`CASE_FINDER` and `STATUTE_GROUNDING` are on in production (set in Vercel; the
code defaults both to off). With the finder on, a search in `/api/analyze` runs:

1. Claude Sonnet 5.6 writes the answer (`CASE_FINDER_WRITER`). Alongside it,
   Claude Haiku 5.5 picks up to 3 cases from the curated list
   (`CASE_FINDER_READER`).
2. Cases Sonnet named that aren't on the list are looked up in A2AJ, and Haiku
   reads the judges' reasons before any is shown.
3. If Sonnet fails, Claude Haiku 4.5 (`ANTHROPIC_MODEL_ID`) writes the answer. If
   the finder fails, the word-matching retrieval (`_caseLawRetrieval.js`) picks the cases. Results
   made either way aren't cached.

There are two ways cases get picked: the case finder (the main path) and the
word-matching rules (its fallback).

Full design, courts' terms and evaluation: `docs/case-finder.md`. Searches are
limited to 20 an hour per address or account; `UNLIMITED_EMAILS` accounts get
1,000.

## Response Format

AI response JSON top-level keys: `summary`, `criminal_code`, `case_law`, `civil_law`, `charter`, `analysis`, `suggestions`.
NOT the legacy `charges`/`cases` format.

`/api/analyze` streams when the request accepts `application/x-ndjson` (the site does), and
answers in JSON otherwise. The stream sends each top-level key as soon as the model has written
it, then the full result, which replaces everything. The model's own `case_law` is never sent
early: cases appear only in the full result, once retrieval has checked them. If the model has to
be asked again after sections were sent, the second try isn't streamed. Cached answers, and
errors before the first section, are JSON with their own status code. `firstSectionMs` in the
`external_api_call` log line is how long the reader waited for the first section.

## Case Summary (`/api/case-summary`)

Returns: `facts`, `held`, `ratio`, `keyQuote`, `significance`. The 18 cases in `landmarkCases.js` are served without a model call, with facts and ratio taken from their `src/lib/caselaw/` entry where there is one; every other case, including the rest of `src/lib/caselaw/`, goes to the model (cached in Redis).
Case text passed as `type: "document"` with `citations: { enabled: true }`; the reply's text blocks are joined and the citation spans are not returned (no client used them).
Do NOT add `output_config.format` — structured output is incompatible with Citations.

## Verification Pipeline

1. AI returns grouped citations → 2. Client extracts from sections → 3. `/api/verify` (max 10) → 4. Server validates against local datasets + CanLII → 5. UI renders badges in `ResultCard`

## Case Law Database (`src/lib/caselaw/`)

Domain-split modules merged by `index.js` into `MASTER_CASE_LAW_DB`: `criminal`, `criminalLeading` (the 32 Supreme Court cases from PR 133), `charter`, `constitutional`, `indigenous`, `administrative`, `family` and `youth`. The case finder picks from this list.
**Add domain**: create `src/lib/caselaw/<domain>.js`, export array, spread in `index.js`.
**Scaling**: at >500 cases, migrate to SQL. Schema maps 1:1.

## Filtering

`FiltersPanel` controls booleans → `buildSystemPrompt()` → enforced server-side via allowlist.

## Client Storage

- `useSearchHistory`: in-memory only for the active session, capped at 20 entries
- `useBookmarks`: localStorage persistence

## Environment Variables

Every variable the code reads is listed, with what it does, in `.env.example`.
Only `ANTHROPIC_API_KEY` is required. Production values are in Vercel.
