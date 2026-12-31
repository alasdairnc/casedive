# CaseDive Roadmap

What's next, in order. Rebuilt on 27 December 2026 and updated on 29 and 30
December from recent sessions, merged PRs (up to #206) and the live setup. Start
a session from this list, and delete an item when it's done: git keeps the
history. What shipped recently is at the end.

**The goal for now:** better answers, and a project that stays tidy. Promoting
the site and charging for it come later.

## Now: better answers

1. **Fix the case finder's weak answers.** It has been live since 27 December
   2026 and has met its targets in both full runs since 28 December. The details
   are in `docs/case-finder.md`.
   - Find out why right cases the answer named don't show: R v Théroux on fraud,
     which is on our list, and R v Gruenke on confidential talks and R v Ruzic on
     duress, which aren't, so the reading step turned them down.
   - Stop R v Briscoe, on helping someone else's crime, showing for a person whose
     own fight ended in a death. It's live.
   - Stop R v Steele, on dangerous offenders, showing when someone only says they
     were robbed. The finder should show nothing when a visitor only reports a
     crime.
   - Read R v Moquin and R v Sheppard on CanLII. They're the only two cases from
     testing that Claude couldn't check against the judgment.
   - Rerun the evaluation after any change to the finder.
2. **Add Quebec (Attorney General) v Luamba, 2026 SCC 45**, to the curated list. It
   ended random traffic stops under Quebec's law on 18 December 2026. The R v
   Ladouceur entry mentions it, but it has no entry of its own. The finder picks
   from this list, so rerun its evaluation before merging.
3. **Apply the review of the 32 leading cases** (PR 133, in
   `src/lib/caselaw/criminalLeading.js`). On 30 December each summary was checked
   against the Supreme Court judgment: every citation and outcome is right. PR 204
   fixed the R v Hibbert and R v St-Cloud wording. Not yet changed in the code:
   - Later-law notes: *R v Khelawon* (R v Bradshaw, 2017 SCC 35, narrowed when
     supporting evidence counts), *R v Ahmad* (the Williams result was 5–4),
     *R v Daviault* (R v Brown struck the 1995 s. 33.1), *R v Seaboyer* (s. 276
     amended in 2018 and upheld in R v J.J., 2022 SCC 28).
   - *R v Ladouceur* relies on Luamba, which is new: the owner should read that
     entry. No lawyer has checked any of the summaries.

   Cached answers can show the old wording for up to 7 days.
4. **Then the 18 known search failures**, if they still matter. They test the
   older word-matching rules, which only pick cases when the finder is off or
   fails. See `docs/session-failure-evals.md`.
5. **Fix the small gaps left by the December answer fixes.**
   - The backup model (Haiku 4.5) once gave aggravated assault a 10-year maximum.
     It's 14. It also sometimes sets the bar for manslaughter too high.
   - A sentencing question inside an offence question, such as a conditional
     sentence for dangerous driving, loses its sentencing case under the older
     word-matching rules.
6. **Score the visitor review fixes.** PR 185 fixed nine findings from the 27
   December review and PRs 212 to 215 the last four. Run `/ui-panel` again to
   score the change.

## Repo hygiene

A checklist, so the repo stays easy to pick up. Check it when you open a PR and
once a month.

Every task:

- [ ] One branch per task, started from `origin/main`. Never reuse a branch whose
  PR has merged.
- [ ] `/verify` before pushing, then a draft PR with CI green.
- [ ] Docs change in the same PR as the code they describe:
  - a new or changed flag, model or variable: `CLAUDE.md`, `.env.example` and
    `docs/architecture.md`
  - a change to how cases are picked: `docs/case-finder.md`, with a fresh
    evaluation
  - an endpoint added or removed: the file list in `docs/architecture.md` (the
    Hobby plan allows 12; 7 are used)
  - a finished roadmap item: delete it here, and add a line to "Shipped
    recently"
- [ ] A prompt or rule change that changes answers bumps the cache key in
  `api/_analyzeCache.js` and says why in the comment beside it.
- [ ] Ship one PR at a time. After each merge, check that the Production
  deployment succeeded on that commit before merging the next.

About once a month:

- [ ] Delete merged branches. GitHub deletes them on merge now: every branch
  from #196 on is gone. On 30 December 2026 there were still 59 older ones
  besides `main`: 54 from merged PRs (the newest #195), 3 from closed ones
  (`docs/roadmap-refresh` and two Dependabot) and 2 with no PR
  (`claude/weekly-digest-2026-09-29`, `security-autofix/2026-04-14`).
- [ ] Merge or close Dependabot PRs and clear its alerts. No PR stays open past 30
  days without a reason written on it. Major versions are pinned by policy.
- [ ] Run `/archiver` for old chats and worktrees.
- [ ] Third-party Actions (anything not `actions/*`) stay pinned to a full commit
  SHA with a `# vX.Y.Z` comment. Dependabot bumps the SHA monthly.
- [ ] Check Sentry for new errors.
- [ ] Reread this file and take out what's done or no longer true. Trim
  "Shipped recently" to the last month.

One-off:

- **Make `keyed-filter-gate` a real check.** It's required on `main`, but it
  passes by skipping because `CANLII_API_KEY` isn't a GitHub Actions secret. Run
  `npm run test:filter:keyed` first: an October run passed 16 of 19, and once the
  key is in, a failure blocks every merge.

## Architecture cleanup

Ranked by value for the effort. Each is its own PR, and none changes what a
visitor sees unless it says so.

1. **Cut the word-matching rules.** They run only when the case finder fails.
   `api/_caseLawRetrieval.js` is now split into `api/_caseLaw*.js` modules
   (#206), so each rule is easier to find. Cut the ones the gold eval shows
   aren't needed, running `npm run eval:retrieval-gold` before and after.
2. **Decide on `RETRIEVAL_FULLTEXT`** (`api/_corpusRanker.js`, off in
   production). The gold eval still compares with it, so drop it only together
   with that comparison.

## Owner only

1. **Finish the 10 trial searches** on casedive.ca and note any odd case. Three
   are recorded so far, one of them on a preview.
2. **Add `CANLII_API_KEY`** in GitHub → Settings → Secrets and variables →
   Actions, once the keyed check passes locally (see Repo hygiene).
3. **Check Vercel for unused variables** (Settings → Environment Variables).
   Delete any that start with `STRIPE_`, `VITE_AUTH_MAGIC_LINK` and
   `RETRIEVAL_HEALTH_TOKEN`. Nothing reads them.
4. **Delete two old keys in Upstash:** `metrics:retrieval:failure-index:v3` and
   `metrics:retrieval:totals:v3`, if they're still there. Do it before approving the
   privacy policy cleanup scheduled for 12 January 2027.
5. **Review the privacy policy cleanup on 12 January 2027.** The last saved topic
   notes expire by 11 January (PR 180), and a scheduled session on the owner's Mac
   prepares the change that day. It commits locally and doesn't push.
6. **Confirm Supabase migration `0003_restrict_direct_access.sql` was run**
   (PR 181). Merging doesn't run it: it has to be pasted into the Supabase SQL
   editor.

## Later

- **Get users.** Ask A2AJ for a higher request limit first: today's only
  guarantees about 40 new searches an hour across the whole site. Don't add
  monitoring until there are users to monitor.
- **Google sign-in.** The code is in and hidden. Setup is in section 5 of
  `docs/auth-setup.md`. Worth doing once people are signing up.
- **A newer model for `/api/analyze`.** The last trial was reverted. Follow
  `docs/model-upgrade-plan.md`, because a model swap changes which cases show.
- **Charging.** Billing is parked (`docs/adr/0002-park-stripe-billing.md`). It
  needs the legal gate cleared first (section 6 of the monetization plan, in the
  owner's private notes), and permission from some courts
  (`docs/case-finder.md`). `public/terms.html` dates from March 2026 and hasn't
  been checked against that gate.

## Leave alone

- **BC and Yukon courts stay out** of the finder unless the BC courts say a free
  public tool is fine.
- **Retrieval health stays removed**, and so does `/api/filter-quality`. Search
  metrics are one log line per search, and Sentry catches errors.

## Shipped recently

PRs #164 to #206, merged in late December 2026. Keep about a month here;
`git log` has the rest.

- **Phones collapse the search over results**: like desktop, the search box and
  filters fold into a one-line bar with "Edit search" once results show, instead
  of filling the first screen above them. The page now starts at the top, with
  the header and the search in view.
- **Legal aid on the search-limit message**: "You've used all your searches for
  now" adds a line on legal aid and duty counsel and the "Find legal aid in
  your province" link, so someone facing a charge isn't left waiting with
  nowhere to go. Other errors are unchanged.
- **Old cases explain their badge**: "Pre-2000 — verify on CanLII" is now
  "Decided before 2000 — check CanLII" on the card and in the PDF, and the card
  says why our check can't confirm most older cases and that it doesn't mean
  the case is wrong.
- **Penalties say they aren't the usual sentence**: under "Highest penalty the
  law allows", cards now say most sentences are well below it and what a judge
  goes on. Offences with a minimum say the sentence falls between the two;
  murder and high treason (mandatory life) say nothing extra.
- **Section 145 cards say what they're about**: a card for s. 145(4) (breaking
  an undertaking) was headed "Escape and being at large without excuse", the
  heading of the whole section. Cards for ss. 145(2) to (5) now name missing
  court, a notice or summons, an undertaking or a release order.
- **Removed `/api/filter-quality`**: the token-gated JSON view of the old
  word-matching filter settings, along with its test, its `vercel.json`
  entries, `RETRIEVAL_HEALTH_TOKEN` and the filter settings only it read. Frees
  one of the 12 function slots (7 used). Filter tuning (`npm run test:filter`)
  is unchanged.
- **CDSA and YCJA subsection cards show their own subsection**: "CDSA s.
  11(7)" (search without a warrant in urgent cases) showed the s. 11(1) warrant
  rules and stopped before the part it was about, on the results page and in
  the PDF. Cited subsections now get their own checked summary where one is
  written (CDSA s. 11(1), (5) to (8), YCJA s. 146(2)), or the whole section
  summary. Grounded cache key is now `g2`.
- **Separate Sign up and Sign in buttons** in the header: Sign up (teal) opens
  the account dialog on its Sign up tab (renamed from Create account; the
  submit button still says Create account), Sign in on Sign in. Auth logic is
  unchanged.
- **PDF export fixed**: cases show their names over the citation, each case
  carries the CanLII check's answer as worded on the page (no unrenderable ✓),
  the legal analysis keeps its paragraphs with the accent bar beside all of
  them, sections and entries no longer split across pages, the footer and page
  numbers are on every page, the title is "Legal research summary" and the
  accent is a print-safe teal. The PDF cache key now carries a layout version.
- **Security audit follow-ups** (30 December): the gitleaks Action is pinned to a
  commit SHA instead of the movable `v3` tag, and `minimatch` is updated to
  11.0.31, which clears a Dependabot alert. GitHub settings from the same audit
  were changed in the dashboard, not here.
- **Code split up** with no change in behaviour: `api/analyze.js` into
  `_analyze*.js` modules (prompt, model, cache, ranking, fixes, case law,
  telemetry; #205), and `api/_caseLawRetrieval.js` into ten `_caseLaw*.js`
  modules (#206).
- **One summary per case** (#204): `/api/case-summary` takes facts and ratio
  for the 16 shared cases from `src/lib/caselaw/`, so a fix there reaches both.
  It also corrected two outcomes visitors saw (R v Grant: the gun was admitted;
  R v Woods: about "forthwith", not s. 10(b)) and the Hibbert and St-Cloud
  wording.
- **Open case-law search removed** (#203). It was off in production and the
  case finder replaced it.
- **Case finder live** on 27 December, by a Vercel flag (fixes in #186, #192,
  #195): Sonnet 5.6 writes,
  Haiku 5.5 picks and reads cases, Haiku 4.5 is the backup writer. Listed cases
  the writer names get their own relevance check, police cases drop out when
  police didn't act, and case reasons no longer repeat the visitor's facts.
- **32 leading Supreme Court cases** added to the curated list, now 131 cases,
  with self-defence and party-liability questions recognised (#133). Smith v
  Jones added (#172) and the Vavilov summary corrected (#164). Evaluation
  recorded in `docs/case-finder.md` (#194, #196).
- **Answer fixes** (#175, #182, #187, #189, #190, #193): the main charge first,
  s. 267 versus s. 268 for broken bones and threats, parties to an offence under
  s. 21 (helping, encouraging, shared plans, failing to act), and a life maximum
  for robbery.
- **Results page** (#173, #176, #178, #185, #191): plainer words for
  non-lawyers, "Why it matched" on each case, the charge described first, Charter
  cards matched to the Charter, and only cases CanLII confirmed counted as
  verified.
- **Citation checks** (#183, #184, #188): text after the model's JSON is
  ignored, case-summary quotes are checked, a section-only check says so, and
  low Criminal Code sections link to the Code.
- **Security** (#179, #180, #181, #198): tighter rate limits (one quota per IPv6
  /64, 503 in production without Redis), 400 for malformed input, only the page
  path sent to analytics, direct table access removed in Supabase, and the two
  CodeQL alerts cleared.
- **Search limits** (#170): 20 searches an hour per address or account, with an
  exemption list for the owner's account.
- **Docs** (#169, #171, #194, #196, #199, #200, #201, #202): this roadmap and
  its repo hygiene checklist, the case finder's evaluation, a full
  `.env.example`, and the cloud-session merge rule.
