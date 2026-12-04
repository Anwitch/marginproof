# ADR 0001: OR-Tools CP-SAT with integer rupiah

## Status
Accepted

## Date
2026-12-05

## Context
MarginProof has to search every cart for margin breaks, find worst cases and minimal carts, binary-search prices and run a fix loop. Each answer has to be exact to Rp1. The money maths includes floor division, min/max for caps, and conditional rules (min spend, thresholds, combinability).

## Decision
Use Google OR-Tools CP-SAT as the only required solver. All money is whole rupiah (`int`), and every rounding step is explicit (floor or round, at line or order level). Z3 is optional, only for explaining conflicts with unsat cores.

## Alternatives considered
- **Z3 (SMT) as the main engine.** It is good at yes/no questions, but weaker and slower at optimisation (worst case, minimal exploit), and integer division is awkward.
- **MILP (e.g. HiGHS, CBC).** It optimises well, but floor division and conditional caps need fiddly big-M encodings and are prone to float tolerance problems.
- **Brute-force enumeration.** Fine for the answer key on small carts. It does not scale and cannot prove there are no leaks.

## Consequences
- Integer arithmetic matches how rupiah is actually charged, so there are no float errors.
- One engine covers all six queries.
- Percent values must be scaled to integers (e.g. `100·net_margin < τ_pct·net_revenue`).
- Quantities must be bounded (Qmax per SKU class) to keep the search finite and fast.
