# CaseDive Roadmap

What's next, in order. Rebuilt on 27 December 2026 from recent sessions, merged
PRs and the live setup. Start a session from this list, and delete an item when
it's done: git keeps the history.

**The goal for now:** better answers, and a project that stays tidy. Promoting
the site and charging for it come later.

## Now: better answers

1. **Fix the case finder's weak answers.** It has been live since 27 December
   2026, although it narrowly missed two of its targets. The details are in
   `docs/case-finder.md`.
   - Finish the full evaluation, which stopped at 50 of 212 on 28 December.
   - Find out why the reading step turns down right cases the answer named, such
     as R v Ruzic on duress.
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

## Upkeep

Every task:

- One branch per task, `/verify`, PR, CI green, squash-merge.
- `/deployer` lists what's ready and ships what the owner names. Merging to
  `main` deploys the site.

About once a month:

- Merge or close Dependabot PRs and clear its alerts. No PR stays open past 30
  days without a reason written on it. Major versions are pinned by policy.
- Delete merged branches on GitHub, and run `/archiver` for old chats and
  worktrees.
- Check Sentry for new errors.
- Reread this file and take out what's done or no longer true.

One-off cleanup:

- **Make `keyed-filter-gate` a real check.** It's required on `main`, but it
  passes by skipping because `CANLII_API_KEY` isn't a GitHub Actions secret.
- **Decide on two unmerged branches from September:** `feat/criminal-code-topics`
  and `wip/auth-polish`. Finish or delete each one.

## Owner only

1. **Finish the 10 trial searches** on casedive.ca and note any odd case. Three
   are recorded so far, one of them on a preview.
2. **Add `CANLII_API_KEY`** in GitHub → Settings → Secrets and variables →
   Actions.
3. **Check Vercel for unused variables** (Settings → Environment Variables).
   Delete any that start with `STRIPE_`, and `VITE_AUTH_MAGIC_LINK`. Nothing
   reads them.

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
