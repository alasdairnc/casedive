# CaseDive Roadmap

What's next, in order. Rebuilt on 27 December 2026 and updated on 29 and 30
December from recent sessions, merged PRs (up to #201) and the live setup. Start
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
   against the Supreme Court judgment: every citation and outcome is right. Not
   yet changed in the code:
   - *R v Hibbert:* the last sentence slightly misstates why a new trial was
     ordered. The error was that the jury was never told duress can excuse
     someone who had the intent, not the safe-avenue instruction.
   - *R v St-Cloud:* the justice of the peace detained him on both the public
     safety and public confidence grounds (s. 515(10)(b) and (c)), not only (c).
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
6. **Finish the visitor review of 27 December.** PR 185 fixed nine of its findings.
   Check each of these is still there, fix it, then run `/ui-panel` again to score
   the change.
   - The s. 145(4) card is headed "Escape and being at large without excuse".
   - Nothing says a maximum penalty isn't the usual sentence.
   - "Pre-2000 — verify on CanLII" isn't explained.
   - The search-limit message has no legal aid link.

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
    Hobby plan allows 12; 8 are used)
  - a finished roadmap item: delete it here, and add a line to "Shipped
    recently"
- [ ] A prompt or rule change that changes answers bumps the cache key in
  `api/analyze.js` and says why in the comment beside it.
- [ ] Ship one PR at a time. After each merge, check that the Production
  deployment succeeded on that commit before merging the next.

About once a month:

- [ ] Delete merged branches. GitHub is set to do it on merge, but on 30
  December 2026 there were still 59 besides `main`: 54 from merged PRs, 3 from
  closed ones (`docs/roadmap-refresh` and two Dependabot) and 2 with no PR
  (`claude/weekly-digest-2026-09-29`, `security-autofix/2026-04-14`). Some are
  from PRs merged on 28 and 29 December, so find out why they weren't deleted.
- [ ] Merge or close Dependabot PRs and clear its alerts. No PR stays open past 30
  days without a reason written on it. Major versions are pinned by policy.
- [ ] Run `/archiver` for old chats and worktrees.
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

1. **Keep one summary per case.** `src/lib/landmarkCases.js` has 18 cases with
   their own summaries, and 16 of them are also in `src/lib/caselaw/` with
   different ones. `/api/case-summary` serves the first set and the case finder
   reads the second, so a correction made in one place doesn't reach the other.
   Move the structured summaries into `src/lib/caselaw/` and have both read from
   there. Run `npm run eval:retrieval-gold` before and after, because the
   word-matching rules also use `landmarkCases.js` for search seeds.
2. **Remove the open case-law search.** There are three ways cases get picked:
   the case finder (main path), the word-matching rules in
   `api/_caseLawRetrieval.js` (its fallback) and the older A2AJ search in
   `api/_openCaseSearch.js` (`OPEN_CASE_SEARCH`, off, and "Leave alone" below
   keeps it that way). The third is dead weight: it still adds an `o` to the
   cache key, has its own eval script and doc, and includes the BC and Yukon
   courts. Delete it, or move its doc to `docs/archive/`, once the owner agrees.
   `RETRIEVAL_FULLTEXT` (`api/_corpusRanker.js`, also off) is the same question,
   but the gold eval still compares with it, so decide on it separately.
3. **Shrink the word-matching rules.** `api/_caseLawRetrieval.js` is about 3,400
   lines and now runs only when the finder fails. Split it, or cut the rules the
   gold eval shows aren't needed. Run the eval before and after.
4. **Split `api/analyze.js`** (about 1,500 lines): the cache key, the two
   writers and the case-finder handoff could each be their own `_` module. That
   doesn't use up a function.

## Owner only

1. **Finish the 10 trial searches** on casedive.ca and note any odd case. Three
   are recorded so far, one of them on a preview.
2. **Add `CANLII_API_KEY`** in GitHub → Settings → Secrets and variables →
   Actions, once the keyed check passes locally (see Repo hygiene).
3. **Check Vercel for unused variables** (Settings → Environment Variables).
   Delete any that start with `STRIPE_`, and `VITE_AUTH_MAGIC_LINK`. Nothing
   reads them.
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

- **`OPEN_CASE_SEARCH` stays off** until it's removed (Architecture cleanup,
  item 2). The case finder replaced it, and the older search still includes the
  BC and Yukon appeal courts.
- **BC and Yukon courts stay out** of the finder unless the BC courts say a free
  public tool is fine.
- **Retrieval health stays removed.** Search metrics are one log line per search,
  and Sentry catches errors.

## Shipped recently

PRs #164 to #201, merged in late December 2026. Keep about a month here;
`git log` has the rest.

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
- **Docs** (#169, #171, #194, #196, #199, #200, #201): this roadmap, the case finder's
  evaluation, a full `.env.example`, and the cloud-session merge rule.
