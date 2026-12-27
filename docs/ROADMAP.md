# CaseDive Roadmap

Kept deliberately short. Each Claude Code session should start from this list,
not from archaeology. Delete an item when it is done; the audit log in
`.claude/skills/casedive-audit/AUDIT_LOG.md` keeps the history.

## Owner-only setup

1. **Roll out sign-in with emailed codes** (the magic link is gone; sign-up and
   reset now use a code). In order: paste `supabase/templates/confirm_signup.html`
   and `recovery.html` into Supabase (they carry the code and still the button),
   deploy, run the live smoke test in section 7 of `docs/auth-setup.md`, then
   paste the code-only copies of both templates (already in the repo). Delete
   `VITE_AUTH_MAGIC_LINK` from Vercel if it is set.
2. **Remove the four `STRIPE_*` variables** from Vercel → Settings → Environment
   Variables. Nothing reads them since billing was parked.

Done on 2026-09-25: RLS verified on the three user tables, branch protection on
`main`, Dependabot's first batch merged, custom SMTP through Resend (SPF, DKIM
and DMARC passing; reset email landed in a Gmail inbox), confirm-signup, reset
and magic-link templates branded (a live sign-in link from the new modal
landed in the inbox with the branded template; the magic-link option was
removed later), `localhost:5173` added to the redirect URLs.

## Product

1. **Launch the case finder.** Built and merged, off until `CASE_FINDER=on`. It
   has Claude read real decisions instead of matching words. What's left is the
   checklist in `docs/case-finder.md`: decide on the evaluation (it narrowly
   missed two targets, then passed 20 fresh questions), read the cases that
   aren't in the answer key, set a spend limit, try a preview, then switch it on.
2. **Then the 19 known search failures**, if they still matter. They test the
   older word-matching rules, which only pick cases when the finder is off or
   fails (`docs/session-failure-evals.md`). CI's `keyed-filter-gate` also covers
   those rules, but it passes by skipping until `CANLII_API_KEY` is a GitHub
   secret.
3. **Finish #133: 32 Supreme Court cases** for the curated list. Fix the Cinous
   and Khelawon summaries and the Briscoe mismatch, then have a person check all
   32 against the judgments. The finder picks from this list too, so rerun its
   evaluation afterwards.
4. **Traffic before telemetry.** The retrieval-health store had 57 events all time,
   so it, its dashboard, the autofix and performance workflows were removed in
   Dec 2026. Retrieval metrics are now one structured log line per search
   (`api/_retrievalMetrics.js`), and Sentry catches errors. Do not add monitoring
   until there are users to monitor; do get users. Ask A2AJ for a higher request
   limit before promoting the site.
5. **Legal layer before money.** The gate is in `docs/monetization-plan.md`, which
   is git-ignored, so it's only on the owner's machine. `public/terms.html` exists
   and says CaseDive isn't legal advice, but it dates from March 2026 and nobody
   has checked it against the gate. Charging also needs permission from some
   courts (`docs/case-finder.md`).
6. **Billing is parked.** Endpoints, Stripe client, tests and one-off scripts were
   removed; `_subscription.js`, migration `0001` and the docs stay. To revive:
   restore the files from the commit before `chore(billing): park`, `npm i stripe`,
   build the UI, clear the legal gate first.
7. **Google sign-in, optional.** The code is in; it stays hidden until the
   OAuth client is set up and `VITE_AUTH_GOOGLE=true` (section 5 of
   `docs/auth-setup.md`). Worth doing once people are signing up.
8. **Leave `OPEN_CASE_SEARCH` off.** The case finder searches the same index and
   reads each case before showing it. The older search doesn't, and it still
   includes the BC and Yukon appeal courts.

## Hygiene rules that keep this list short

- One branch per task, `/verify`, PR, CI green, squash-merge, delete branch.
- When the Sunday digest lands, spend 20 minutes on its watch list and the
  Dependabot batch. Close or merge; never let a PR pass 30 days.
- New dependency majors are pinned by policy; Dependabot is configured to skip them.
