# Case finder

**Goal:** someone types what happened and sees real Canadian cases that
actually help answer it, or no case at all.

**Status: on at casedive.ca since 27 December 2026.** The code's default is off:
`CASE_FINDER=on` in Vercel turns it on, and removing it and redeploying turns it
off. The two modes have separate caches (`c5` in the analyze cache key).

| Job | Model | Where it's set |
| --- | --- | --- |
| Writes the answer | Claude Sonnet 5.6 | `CASE_FINDER_WRITER` in `api/_constants.js` |
| Backup writer if Sonnet fails | Claude Haiku 4.5 | `ANTHROPIC_MODEL_ID` default in `api/_constants.js` |
| Picks, checks and reads cases | Claude Haiku 5.5 | `CASE_FINDER_READER` in `api/_constants.js` |

Searches are limited to 20 an hour per address, or per account when signed in
(`rateLimitPerHour` in `api/_subscription.js`); accounts listed in `UNLIMITED_EMAILS` get 1,000.

Code: `api/_caseFinder.js`, `api/_a2aj.js`, `api/_anthropic.js`,
`src/lib/caseNames.js`. The reasons are in
[ADR-0004](adr/0004-read-the-case-before-showing-it.md).

## How a search works

1. Claude Sonnet 5.6 writes the answer and names cases it knows. At the same
   time Claude Haiku 5.5 reads our curated list and picks up to 3 that apply.
   Cases from our list that Sonnet names but Haiku didn't pick get a check of
   their own, from our entry. The ones that fit are shown after Haiku's picks. The
   check also says whether police acted. If they didn't, code drops our cases on
   police searches, stops and the right to a lawyer. The picker and the check
   both say whether anyone else took part in the offence. If nobody did, code
   drops our cases on party liability (s. 21), such as R v Briscoe. If the check
   fails, they're left out and the result isn't cached. A case Sonnet names is
   matched to our list by name, year and court, with accents ignored, or by its
   exact citation when the name is the same case.
2. Each case Sonnet named that isn't in our list is looked up in
   [A2AJ](https://a2aj.ca), a free index of Canadian decisions. The name, court
   and year all have to match a real decision, or the case is dropped.
3. Haiku reads the judges' own reasons and says whether a lawyer would rely on
   that case here. If it says no, or can't answer, the case is dropped. Steps 2
   and 3 are skipped when Haiku finds no legal question (see step 4): only our
   own cases can show then.
4. Only if nothing is left, Sonnet's legal search terms are run against A2AJ and
   the top 3 hits are read the same way. This is skipped when Haiku finds no
   legal question: the scenario is too vague, or someone only reports being the
   victim of a crime.
5. Up to 3 cases are shown: ours first, then the others. Each says why it
   matched. Haiku writes that in a call of its own, from our entry or the
   holding: asked to explain while picking, it picked worse.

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
npm run eval:case-finder                 # all 212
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
2026 and [run since](#results-with-bc-and-yukon-out). The rules pass 10. The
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

### Results with BC and Yukon out

Both runs were on the subscription, on the finder code in `main` at 6104456.
Each question was run once. No prompt or pass mark was changed after. Two labels
were, on 25 December (see "Changes to the key" above). These are the scores with
the old ones.

| Check | Target | 28 session failures | All 192 | 20 fresh questions |
| --- | --- | --- | --- | --- |
| Right case shown | 9 in 10 | **14 of 17** | 111 of 114 | 14 of 14 |
| Best case shown | none set | 12 of 17 | 102 of 114 | 14 of 14 |
| Scenarios with a wrong case | 0 | 0 | **1** | 0 |
| Look-alikes refused | all but 1 | none in this set | 16 of 16 | none in this set |
| No answer in the key, nothing shown | none set | 8 of 11 | 52 of 78 | 6 of 6 |

**The full evaluation missed its written targets** (run 24 December 2026). The
bar for the 28 was 15 of 17. The three misses:

- *Back door kicked in, belongings gone:* nothing shown, R v Auger expected. The
  finder is meant to show nothing when someone only reports a crime, so the key
  and the design disagree.
- *Charged after leaving bruises on a stepson:* showed Canadian Foundation for
  Children, on parents using force. R v Moquin, on bodily harm, was expected.
- *Counsellor told the police:* showed R v Gruenke and R v Hodgson. [1999] 1 SCR
  455, on when confidential talks can be disclosed, was expected.

The owner left the first two to Claude, which counted them as misses: changing
the key after seeing the answers would have made a pass out of a fail. The one
wrong scenario is the tribunal question, which the new labels count as right. The
14 of 17 is the same either way.

**The 20 fresh questions passed** (run 27 December 2026). They are in
`tests/unit/caseFinderFreshSet.js`: 14 with an answer and 6 that should show
nothing. The key and the pass mark (13 of 14, no wrong case) were committed
before the run. Read it with care. The set is small, Claude wrote it after seeing
the finder's prompts, and most of its questions have one well-known leading case.

**To read by hand:** 121 cases from the 192 and 3 from the 20 aren't in the key.
From their summaries, not the decisions, the weakest are:

- R v Briscoe for a coworker with a box cutter, where nobody else was involved.
- R v Marakah for a teacher reading a phone. The key calls it wrong for the
  near-identical vice-principal question.
- R v Mann and R v Grant for a brief ID check. The key calls both wrong for a
  traffic stop with no search.
- Hartley v Cunningham, on who owns a boundary tree, for a fallen branch.
- R v L.T. for a bookstore guard, R v J.F. for speeding, R v Jordan for a bail
  denial, and R v Sheppard for a peace bond.
- R v Hart and R v Oickle for an undercover officer in a cell, both listed ahead
  of R v Hebert, the right one.

### Results with Smith v Jones added

Run 27 December 2026, on the subscription, on all 212 questions at b9b2e00. Only
the curated list changed since the last runs. The answer key and prompts didn't.

| Check | Target | Result |
| --- | --- | --- |
| Right case shown | 9 in 10 | 128 of 130 |
| Best case shown | none set | 118 of 130 |
| Scenarios with a wrong case | 0 | **2** |
| Look-alikes refused | all but 1 | 16 of 16 |
| No answer in the key, nothing shown | none set | 57 of 82 |

**It still misses the target of no wrong case.** The two wrong ones:

- *Vice-principal scrolled through a tablet:* showed R v Marakah, on police
  reading text messages.
- *"Someone robbed me":* showed R v Steele, on dangerous offenders. The finder is
  meant to show nothing when someone only reports a crime.

The two misses:

- *Back door kicked in:* nothing shown, as before.
- *Threatened into carrying drugs:* showed R v Noureddine, decided on jury
  selection. The answer named the right cases, R v Ruzic and R v Ryan, and A2AJ
  has both, so the reading step must have turned them down.

The counsellor question is fixed: it shows Smith v Jones, and so does the
therapist one. It no longer shows R v Gruenke, which the answer also named. Smith
v Jones is about warning of future danger, so Gruenke is closer to whether the
Crown can use a confession.

Each question was run once, and answers change between runs. Don't read a
difference of one or two questions as better or worse.

**Cases outside the key, read by Claude.** It read the official summary of each
decision on A2AJ, plus specific paragraphs where the fit was in doubt. No lawyer
has checked this.

| Run | Fits | Weak | Doesn't fit | Couldn't be read |
| --- | --- | --- | --- | --- |
| Earlier runs (124) | 102 | 15 | 5 | 2 |
| This run (120) | 97 | 21 | 2 | 0 |

The two that don't fit in this run are Marakah again, for a teacher who read a
phone, and R v Hilbach, on a minimum sentence, for a lookout. Of the cases listed
above under "To read by hand", Mann and Grant do fit the brief ID check: both say
when an ID stop becomes a detention. The two that couldn't be read are R v Moquin
and R v Sheppard, because A2AJ has no Manitoba or Alberta courts.

### Results with named cases checked

Run 28 December 2026, on the subscription. Before this, a case on our list was
shown whenever Sonnet named it. That is how R v McCraw, on threats, reached a
plain assault search.

The check alone, on cases from our list that the key labels:

| Cases the key calls | Questions used to word it | Held-out questions |
| --- | --- | --- |
| Right, kept | 89 of 89, twice | 33 of 33 |
| Acceptable, kept | 58 and 60 of 74 | 16 of 25 |
| Wrong, kept | 5 of 101, twice | 0 of 20 |

- The key calls R v McCraw neither right nor wrong for the assault question. It
  was counted as wrong here. Added by hand to the cases Sonnet had named, it was
  dropped 6 times out of 6. On three threats questions it was kept every time.
- The reading step's stricter rules were tried first. They dropped 13 of the 89
  right cases, such as Smith v Jones for the counsellor question.

The whole finder, before and after, each question run once:

| Check | 28 before | 28 after | 12 others before | 12 others after |
| --- | --- | --- | --- | --- |
| Right case shown | 15 of 17 | 15 of 17 | 12 of 12 | 12 of 12 |
| Best case shown | 13 of 17 | 13 of 17 | 11 of 12 | 11 of 12 |
| Scenarios with a wrong case | 0 | 1 | 0 | 0 |

The 12 others are the homepage examples and some threat, robbery, detention and
sentencing questions. The full 212 weren't run again.

The one wrong case is R v Marakah for the vice-principal's search again. Only
Sonnet names it: Haiku picked it 0 times in 10. The old code showed it whenever it
was named, including once in three repeats. The check drops it 6 times in 10.

### Results with police cases dropped by code

Run 28 December 2026, on the subscription. R v Marakah was still kept for a school
reading a phone, so the check now answers whether police acted, and code drops
police cases when they didn't.

| Check alone | Before | After |
| --- | --- | --- |
| Marakah kept, the two school questions, 10 times each | 5 of 20 | 0 of 20 |
| Right, kept | 136 of 138 | 136 of 138 |
| Wrong, kept | 7 of 231 | 6 of 231 |

- Telling Haiku more firmly to leave these cases out made it worse: Marakah was
  kept 8 of 20 times. Asking about police before the other questions let 11 wrong
  cases through, so it is asked last.

| Full evaluation, 212 scenarios | 27 December | 28 December | Target |
| --- | --- | --- | --- |
| Right case shown | 128 of 130 | 127 of 130 | 9 in 10 |
| Best case shown | 118 of 130 | 117 of 130 | none |
| Wrong case shown | 2 | 0 | 0 |
| Look-alike refused | 16 of 16 | 16 of 16 | all but 1 |

- All three targets were met for the first time, in one run. Results vary from
  run to run.
- **Schools:** Marakah is gone from both questions, but neither showed R v M (MR),
  the leading case on school searches. The answer named it and the reading step
  turned it down. That step didn't change, and it kept the case on one of the two
  questions on 27 December.
- **Missed:** a man who sold a fund that never existed (Théroux and Zlatic were
  named, then turned down), a kicked-in back door, and a teacher who read a phone.
- **R v Steele** didn't show for "someone robbed me", but only because the answer
  didn't name it. Nothing stops it if it does. A rule that did was tried and taken
  out, because it also checked outside cases on other scenarios that ask nothing.
- 107 cases shown aren't in the answer key. 39 weren't in the 27 December run.
  Going by their summaries, not the decisions, Claude found 31 that fit, 8 weak
  and none that don't fit. The weak ones are Canada (AG) v Bedford (twice),
  R v Moquin, R v Sheppard, St. Lawrence Cement, Maksteel, R v McRae for a
  question that says almost nothing, and Matthews v Ocean Nutrition.

### Results with 32 more cases on our list

Run 29 December 2026, on the subscription, on all 212 questions at 2caec30, the
code merged in #133. That PR added 32 leading Supreme Court cases to the curated
list, which now holds 131, and corrected the summary of R v Briscoe. The answer key
didn't change. Two other changes merged around the time of the 28 December run. The
wording of the reasons under each case changed in #195, and what the answer says
about threats and robbery changed in #193. So the list isn't the only difference.

| Full evaluation, 212 scenarios | 28 December | 29 December | Target |
| --- | --- | --- | --- |
| Right case shown | 127 of 130 | 127 of 130 | 9 in 10 |
| Best case shown | 117 of 130 | 117 of 130 | none |
| Wrong case shown | 0 | 0 | 0 |
| Look-alike refused | 16 of 16 | 16 of 16 | all but 1 |
| No answer in the key, nothing shown | not recorded | 58 of 82 | none |

- All three targets were met again, in one run.
- **Schools:** both questions now show R v M (MR), which is on our list.
- **Threatened into carrying drugs:** shows R v Ryan and R v Hibbert, both now on
  our list. On 27 December it missed.
- **Missed:** the fund that never existed (R v Théroux was named, then not shown),
  the kicked-in back door, and a threat to burn down a shop. That last one showed
  R v McRae and R v Clemente, both on uttering threats, but the key doesn't list
  them for it.
- 117 cases shown aren't in the answer key. Claude read each against its question,
  going by the summaries, not the decisions: 107 fit, 9 are weak and 1 doesn't fit.
  - **Doesn't fit:** R v Briscoe, on helping someone else's crime, for a person who
    "only meant to scare" a friend who died after their fight.
  - **Weak:** R v Moquin for a stabbing, R v Chehil for a pat-down, R v Beatty for a
    child left in a hot van, R v Jordan for a bail denial, R v Asante-Mensah for a
    bouncer, Wilson v Atomic Energy for a locker search, Maksteel for a job refused
    over an old conviction, R v Penunsi for an ex who keeps showing up, and Hartley
    v Cunningham for a fallen branch.

### Weak answers fixed, 31 December 2026

Made in a cloud session with no model access, so **not yet evaluated**. Run
`npm run eval:case-finder` (all 212) before merging. Finder cache key is `c5`.

- **R v Théroux was lost when the answer wrote "Theroux".** Accents were stripped
  to a space, so "Théroux" became "roux" and didn't match. The case then went to
  A2AJ, which found and read it, but it was dropped there as a duplicate of a
  case on our list that wasn't shown. Names now ignore accents, and a citation
  on our list counts as ours when the name is the same case.
- **R v Briscoe for someone who acted alone.** The picker and the check now say
  whether anyone else took part ("others"), asked last as "police" is. When
  nobody did, code drops cases whose topics include s. 21 (Briscoe, Dunlop and
  Sylvester, R v Cador). R v Hibbert, on duress, isn't one of them.
- **R v Steele for "someone robbed me".** It came from outside our list: the
  answer named it and the reading step kept it. When the picker finds no legal
  question, cases from outside our list are no longer read, as the search was
  already skipped. Our own named cases still get their check. The rule tried on
  28 December also sent our cases through a stricter check, which probably cost
  R v Zlatic on the fake fund; this one doesn't touch them.
- **R v Gruenke and R v Ruzic weren't a lookup problem.** Both are found on A2AJ
  by the citations the answer uses, and the judges' reasons are found past the
  headnote, so the reading step saw them and turned them down. Their questions
  now pass with cases from our list (Smith v Jones; R v Ryan and R v Hibbert),
  so the reading step's rules weren't changed.

## Before turning it on

- [x] `public/privacy.html` says search terms and case names go to A2AJ (#146).
- [x] BC and Yukon courts are out.
- [x] Full evaluation again, with the 28 new scenarios: no wrong case shown, at
  least 9 in 10 of the scenarios that have an answer show it, and no more than 1
  look-alike let through. **Run, and not met:** 1 wrong case, and 14 of 17 on the
  28. The 20 fresh questions passed. **Run again on 27 December, still not
  met:** 2 wrong cases. The other two targets were met. **Met on 28 and
  29 December.**
- [ ] Someone reads every case shown that isn't in the answer key, including the
  ones shown for questions the key has no answer to. Claude has, except R v
  Moquin and R v Sheppard.
- [ ] `CASE_FINDER=on` on a Vercel preview, 10 searches, then production. To
  undo, remove it and redeploy. The two modes have separate caches.

**Live on casedive.ca since 27 December 2026.** The owner launched it with boxes
still open above: "it's good enough, we'll keep improving". They ran two searches
on the live site: someone let go after twelve years got a case, and a stolen bike
got none, both as intended.

Left to do:

- Run the full evaluation on the 31 December changes below, and record it here.
- Read R v Moquin and R v Sheppard on CanLII.
- Finish the 10 searches. Only one was tried on the preview: someone let go after
  twelve years got Machtinger v HOJ, a right answer, where the live site with the
  finder off showed no case.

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
- No lawyer has checked the answer key or the summaries on our list.
