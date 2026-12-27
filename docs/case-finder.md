# Case finder

**Goal:** someone types what happened and sees real Canadian cases that
actually help answer it, or no case at all.

Off by default. Set `CASE_FINDER=on` to use it. Code: `api/_caseFinder.js`,
`api/_a2aj.js`, `api/_anthropic.js`, `src/lib/caseNames.js`. The reasons are in
[ADR-0004](adr/0004-read-the-case-before-showing-it.md).

## How a search works

1. Claude Sonnet 5.6 writes the answer and names cases it knows. At the same
   time Claude Haiku 5.5 reads our curated list and picks up to 3 that apply.
   Cases from our list that Sonnet names are kept too, after Haiku's picks.
2. Each case Sonnet named that isn't in our list is looked up in
   [A2AJ](https://a2aj.ca), a free index of Canadian decisions. The name, court
   and year all have to match a real decision, or the case is dropped.
3. Haiku reads the judges' own reasons and says whether a lawyer would rely on
   that case here. If it says no, or can't answer, the case is dropped.
4. Only if nothing is left, Sonnet's legal search terms are run against A2AJ and
   the top 3 hits are read the same way. This is skipped when Haiku finds no
   legal question: the scenario is too vague, or someone only reports being the
   victim of a crime.
5. Up to 3 cases are shown: ours first, then the others.

If Sonnet fails, today's model answers. If the finder fails, today's rules pick
the cases. Results made while something was down aren't cached.

A case from outside our list is never marked "verified on CanLII" unless CanLII
confirms it. Its card says where it came from and to check that it's still good
law, because A2AJ doesn't record whether a case was overturned.

The date and court filters are strict here: a case outside them isn't shown.
With a province picked, that province's courts and the Supreme Court are shown.
For British Columbia and Yukon, nothing is looked up beyond the Supreme Court.

## What leaves the server

- **Anthropic:** the scenario, as today.
- **A2AJ:** case names, citations and Sonnet's search terms. Never the scenario.
- **CanLII:** citations only, as today. It is never searched or scraped.

## Legal position

Read from each source on 2026-12-23. This is a reading of the published terms,
not legal advice.

| Source | Free service | If CaseDive charges |
| --- | --- | --- |
| Supreme Court of Canada | Judges' reasons may be reproduced without permission (SI/97-5) if accurate and not presented as official | Same for the reasons. Headnotes need permission, so they are cut before anything is read |
| Ontario Court of Appeal | Allowed, naming the court, not presented as official | Copies for commercial redistribution need written permission |
| BC courts (not used) | No permission needed for scholarly, journalistic or government use, with due diligence, naming the court | Permission needed, and named for paid legal research tools. Requests made since May 1, 2026 are on hold |
| Nova Scotia courts | Decisions may be reproduced without permission | Commercial redistribution needs written permission |
| Newfoundland and Labrador Court of Appeal | Allowed by any means, if accurate and not presented as official | Not restricted |
| Yukon Court of Appeal (not used) | A2AJ points to the BC courts' terms | Treat as BC |
| A2AJ | Its own work is MIT. Each document keeps its court's terms | Same |
| CanLII | Bulk downloading is not allowed. We only check citations through its API | Same |

What the code does about it:

- Shows the case name, citation, a link and our own summary. No court text.
- Cuts Supreme Court headnotes. If the judges' reasons can't be found in the
  text, the case is dropped.
- Uses only the courts in the table that aren't marked "not used" (`COURTS` in
  `api/_a2aj.js`). Don't add one before reading its terms.
- Keeps no copy of any decision. Only the finished result is cached, 7 days.

**BC and Yukon are left out for launch** (owner's decision, 25 December 2026).
The BC terms name scholarly, journalistic and government use. A free public
research tool isn't clearly any of those, though the only use they restrict is a
"primarily commercial" one. To bring them back, ask the BC courts, then restore
`BCCA` (from 1999), `BCSC` (from 2000) and `YKCA` (from 2000) in `COURTS`.

**Before charging for anything:** take out every court whose terms need
permission, or get the permission first.

## API key or subscription

- **Visitors' searches use the API key.** Anthropic doesn't allow an app to run
  its users' requests on a personal Claude plan.
- **Max and Ultra plans include monthly API credits** ($100 and $200 when read
  on 2026-12-23). Claimed on claude.ai under Settings, then Billing, they pay for
  the API key's use, live site included. Pro and Free don't include them.
- **The evaluation runs on the subscription**, through Claude Code on your own
  machine (`--via subscription`, the default).

## Evaluation

```bash
npm run eval:case-finder -- --limit 28   # the session failures, which run first
npm run eval:case-finder                 # all 192
```

Runs the labelled scenarios through the real code and scores the cases shown.
It never runs in CI. Progress is saved after every scenario, so the full run
skips the 28 already done. `--limit` counts only new ones: running the first
command again does the next 28. It stops when the subscription or A2AJ's hourly
limit runs out. Add `--via api` to use the API key; it stops at `--max-usd`
(default 5).

Read the "to read by hand" list as well as the scores. A case that isn't in the
answer key never counts as wrong, so off-topic picks show up only there.

It also gives Haiku some look-alike cases that don't answer the question, to
check that it refuses them.

The 28 [session failures](session-failure-evals.md) were added on 25 December
2026 and **haven't been run yet**. The word-matching rules pass 9 of them. The
prompts were never adjusted on them, so they're the fairest test so far.

**Changes to the key, 25 December 2026** (owner's decision). These cases were
marked wrong, or not listed, because the shared key covers criminal law only. The
finder isn't limited to criminal law, and they fit the questions:

- Appealing a licensing tribunal's decision: *Baker* and *Vavilov* now count as
  right, and *Housen* as acceptable.
- Digital music royalties: *SOCAN v Entertainment Software Association* now
  counts as right, and *Rogers v SOCAN* as acceptable.

Both changes were made after runs showed these cases, so the two questions no
longer test anything new. The word-matching rules keep the old labels.

Every run up to that date was scored with the old labels, and those scores stand:
the full run of 192 got 111 of 114 with 1 wrong case, which missed the target of
0. The new labels would make it 113 of 116 with none wrong. That is worked out
from the saved answers, not from a new run.

### Results, 24 December 2026

The 164 scenarios there were then, on the subscription, with the BC and Yukon
courts still in. No right answer in the key is from those courts:

| Check | Result | Target |
| --- | --- | --- |
| Right case shown | 95 of 97 | 9 in 10 |
| Best case shown | 89 of 97 | none set |
| Look-alikes refused | 16 of 16 | all but 1 |
| Scenarios with a case the key calls wrong | 2 | 0 |

- The 2 are copyright and tribunal questions. The key treats them as out of
  scope because the tool was criminal law only. The cases shown do fit them.
- The run before this one, on 143 scenarios, scored 84 of 87 and showed seven
  off-topic cases, such as police search cases for an employer's locker search.
  The key now counts those seven as wrong, and none came back. On the same 87
  scenarios the score is now 85.
- The 2 misses: a therapist who told the police (nothing shown), and a teacher
  who read a student's phone (R v Marakah, about police and text messages).
- 102 of the 247 cases shown aren't in the key. Claude read them against their
  questions using the summaries, not the decisions. Most fit. The weakest are
  R v Théroux for a stolen phone and credit card, Turcotte v Lewis for suing the
  man who threw a punch, R v Asante-Mensah for a bouncer, Filice v Complex
  Services for a firing over a breath test, R v Fearon for a car search, and R v
  Marakah above.
- 67 scenarios have no answer in the key, and 43 of them showed nothing.
- The prompts were adjusted using these scenarios, including the 21 added for
  this fix, so expect new questions to do somewhat worse.

## Before turning it on

- [x] `public/privacy.html` says search terms and case names go to A2AJ (#146).
- [x] BC and Yukon courts are out.
- [ ] Full evaluation again, with the 28 new scenarios: no wrong case shown, at
  least 9 in 10 of the scenarios that have an answer show it, and no more than 1
  look-alike let through.
- [ ] Someone reads every case shown that isn't in the answer key, including the
  ones shown for questions the key has no answer to.
- [ ] A monthly spend limit is set in the Anthropic console.
- [ ] `CASE_FINDER=on` on a Vercel preview, 10 searches, then production. To
  undo, remove it and redeploy. The two modes have separate caches.

## Known limits

- A2AJ has no Quebec, Alberta, Saskatchewan, Manitoba or New Brunswick courts,
  and we don't use its BC or Yukon ones. Cases from those places show only if
  they are in our list, which has none from BC or Yukon.
- A2AJ allows 1,000 requests an hour and 5,000 a day per address, and forbids
  systematic scraping. One search makes at most 25, so there is room for at
  least 40 searches an hour. Past the limit, only our own list is used until
  A2AJ allows more. Ask A2AJ for a higher limit before promoting the site.
- About 3 cents a search uncached, against under 1 cent today, and slower:
  a median of 14 seconds in the December 2026 test, against 10 in an earlier one.
- No lawyer has checked the answer key.
