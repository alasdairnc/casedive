# CaseDive Roadmap

What's next, in order. Rebuilt on 27 December 2026 and updated on 29 December from
recent sessions, merged PRs and the live setup. Start a session from this list, and
delete an item when it's done: git keeps the history.

**The goal for now:** better answers, and a project that stays tidy. Promoting
the site and charging for it come later.

## Now: better answers

1. **Fix the case finder's weak answers.** It has been live since 27 December
   2026, although it narrowly missed two of its targets. The details are in
   `docs/case-finder.md`.
   - Find out why the reading step turns down right cases the answer named, such
     as R v M (MR) on school searches.
   - Read R v Moquin and R v Sheppard on CanLII. They're the only two cases from
     testing that Claude couldn't check against the judgment.
   - Rerun the evaluation after any change to the finder.
2. **Finish [PR 133](https://github.com/alasdairnc/casedive/pull/133): 32 Supreme
   Court cases** for the curated list.
   - Claude fixes the Cinous and Khelawon summaries and the Briscoe mismatch,
     then reads all 32 against the judgments and lists every problem found.
   - The owner spot-checks a sample. Nothing ships before that.
   - The finder picks from this list too, so rerun its evaluation before merging.
3. **Then the 18 known search failures**, if they still matter. They test the
   older word-matching rules, which only pick cases when the finder is off or
   fails. See `docs/session-failure-evals.md`.
4. **Fix the small gaps left by the December answer fixes.**
   - The backup model (Haiku 4.5) once gave aggravated assault a 10-year maximum.
     It's 14. It also sometimes sets the bar for manslaughter too high.
   - A sentencing question inside an offence question, such as a conditional
     sentence for dangerous driving, loses its sentencing case under the older
     word-matching rules.
5. **Finish the visitor review of 27 December.** PR 185 fixed nine of its findings.
   Check each of these is still there, fix it, then run `/ui-panel` again to score
   the change.
   - The s. 145(4) card is headed "Escape and being at large without excuse".
   - Nothing says a maximum penalty isn't the usual sentence.
   - "Pre-2000 — verify on CanLII" isn't explained.
   - The search-limit message has no legal aid link.

## Upkeep

Every task:

- One branch per task, `/verify`, PR, CI green, squash-merge.
- `/deployer` lists what's ready and ships what the owner names. Merging to
  `main` deploys the site.

About once a month:

- Merge or close Dependabot PRs and clear its alerts. No PR stays open past 30
  days without a reason written on it. Major versions are pinned by policy.
- Run `/archiver` for old chats and worktrees. GitHub now deletes a branch when its
  PR merges.
- Check Sentry for new errors.
- Reread this file and take out what's done or no longer true.

One-off cleanup:

- **Make `keyed-filter-gate` a real check.** It's required on `main`, but it
  passes by skipping because `CANLII_API_KEY` isn't a GitHub Actions secret. Run
  `npm run test:filter:keyed` first: an October run passed 16 of 19, and once the
  key is in, a failure blocks every merge.
- **Clear the two open CodeQL alerts.** One is a false alarm in a test. The other is
  the HTML stripping in `api/_openCaseSearch.js`, which is switched off.
- **Delete the merged branches** left on GitHub from before it did that itself.
- **Decide on two unmerged branches from September:** `feat/criminal-code-topics`
  and `wip/auth-polish`. Finish or delete each one.

## Owner only

1. **Finish the 10 trial searches** on casedive.ca and note any odd case. Three
   are recorded so far, one of them on a preview.
2. **Add `CANLII_API_KEY`** in GitHub → Settings → Secrets and variables →
   Actions, once the keyed check passes locally (see One-off cleanup).
3. **Check Vercel for unused variables** (Settings → Environment Variables).
   Delete any that start with `STRIPE_`, and `VITE_AUTH_MAGIC_LINK`. Nothing
   reads them.
4. **Delete two old keys in Upstash:** `metrics:retrieval:failure-index:v3` and
   `metrics:retrieval:totals:v3`, if they're still there. Do it before approving the
   privacy policy cleanup scheduled for 12 January 2027.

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

- **`OPEN_CASE_SEARCH` stays off.** The case finder replaced it, and the older
  search still includes the BC and Yukon appeal courts.
- **BC and Yukon courts stay out** of the finder unless the BC courts say a free
  public tool is fine.
- **Retrieval health stays removed.** Search metrics are one log line per search,
  and Sentry catches errors.
