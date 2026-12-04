# ADR 0002: Independent checkout oracle, enforced by an import boundary

## Status
Accepted

## Date
2026-12-05

## Context
A leak found by the solver is only trustworthy if an independent system reproduces it. A "no leak" claim is only trustworthy if the model and an independent checkout agree on many edge-case carts. If the oracle shares code with the solver model, agreement proves nothing. The v1 plan had the oracle as a separate service, but nothing stopped the code from being shared.

## Decision
- The oracle is a sibling Python package, `backend/src/oracle`. It is written step by step from the rule text in `docs/` and `data/`, by Lane B, without reading the solver code.
- A test fails if `oracle` imports anything from `marginproof`, or if `marginproof` imports `oracle`. `marginproof.verify` talks to the oracle only through its HTTP contract.
- For the hackathon deploy, the oracle FastAPI app is mounted under `/oracle` in the same process, so there is one Render service.

## Alternatives considered
- **A separate deployed service.** It is independent at the network level, but it doubles the deploy work and doesn't stop copy-pasted logic. The code boundary is what matters.
- **The oracle reuses `core.pipeline`.** Less code, but agreement would then be guaranteed and meaningless.

## Consequences
- Some calculation logic exists twice, on purpose.
- A disagreement is a finding (a model bug, an oracle bug, or implementation drift). It is never smoothed over.
- In production, the sandbox is replaced by real checkouts (Shopify draft orders, marketplace calculators) behind the same contract.
