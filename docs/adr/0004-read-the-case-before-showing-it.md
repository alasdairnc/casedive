# ADR-0004: Read the case before showing it

**Status:** Accepted, off until the full evaluation passes
**Date:** 2026-12-23
**Deciders:** Alasdair (owner)

## Context

The goal is accurate, relevant case law for whatever someone types. Two things
stood in the way:

- The curated list holds 98 cases, so many questions have no answer in it.
- Word-overlap rules decide what is shown. In the December 2026 tests they
  dropped right answers the model had named, such as R v Cody and R v Paice.

A model naming cases from memory isn't enough on its own, because it can get
the citation wrong or name a case that doesn't fit.

## Decision

Claude may name any case, but a case is shown only if it is on our curated list
and picked or checked for this scenario, or if it was found in a public court
index and read against this scenario. Details are in [case-finder.md](../case-finder.md).

It sits behind `CASE_FINDER`, and today's rules stay as the fallback.

## Options considered

- **Keep the rules and add cases by hand.** Safe, but slow, and the rules would
  still drop right answers.
- **Trust the model's citations once CanLII confirms they exist.** Shows real
  cases that don't fit.
- **Download or scrape CanLII.** Its terms don't allow it.
- **Keyword search first.** In the test it returned weak matches, so it only runs
  when nothing else was found.
- **One model for everything.** Haiku picked cases as well as Sonnet in the split
  test and costs far less, so Sonnet only writes.

## Consequences

- Costs about 3 cents a search uncached, against under 1 cent.
- Cases from courts A2AJ doesn't cover are dropped even when they are right.
- Charging for CaseDive needs the courts' terms cleared first.
- Reading only the judges' reasons, not the headnote, is a change from the test
  that led here, so the full evaluation has to confirm it.
