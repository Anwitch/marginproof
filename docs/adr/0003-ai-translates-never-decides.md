# ADR 0003: AI translates and explains; it never computes or decides

## Status
Accepted

## Date
2026-12-05

## Context
Rules arrive in human language (promo briefs in Indonesian or English, B2B contracts, fee announcements), so an LLM is the practical way to turn them into the model. But LLMs make arithmetic mistakes and can sound confident when they are wrong, and a false "no leak" is the most damaging failure this product can have.

## Decision
The LLM has three jobs only:
1. translate human-language rules into model elements, each with a source span;
2. propose a repair when the model and the oracle disagree;
3. fill an explanation template in English or Indonesian.

It never produces a number that is shown as a result, and never decides whether something is safe. Every translated element goes through schema, unit-sanity, span and coverage checks. A repair is accepted only if the oracle then agrees. Structured inputs (JSON, CSV) are parsed by code. The provider sits behind one interface, with a response cache and a keyword fallback so the demo runs offline.

## Alternatives considered
- **LLM-only analysis.** This is one of the baselines. It is expected to make arithmetic errors, and it can't prove anything.
- **No AI, forms only.** Safe, but it loses the "reads your brief and your contract" value and the bilingual explanations.

## Consequences
- Every claim can be traced back to the solver and the oracle, not to the model's wording.
- Text that can't be mapped shows up as Not modelled or Needs review instead of being silently dropped.
- The AI cannot be the cause of a false "no leak". A wrong translation can be, which is why coverage and agreement are gates.
