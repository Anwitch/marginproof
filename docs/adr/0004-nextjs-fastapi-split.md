# ADR 0004: Next.js web app with a FastAPI backend

## Status
Accepted

## Date
2026-12-05

## Context
The v1 plan left the choice open between Streamlit (about 1 day of UI) and Next.js (about 1.5 days, more polish). The team has three people, and one lane can work on the UI full time. The team already ships Next.js + Tailwind in another project.

## Decision
- `web/`: Next.js (App Router) + Tailwind + Recharts (shadcn/ui chart pattern), deployed on Vercel.
- `backend/`: FastAPI, deployed on Render.
- The web app's API types are generated from FastAPI's OpenAPI schema.
- Lane C builds the screens against typed fixture JSON until the API is live.

## Alternatives considered
- **Streamlit.** Faster to start and Python only, but it is harder to build the waterfall chart, the evidence flow and the polish that judges notice. It also gives Lane C no reason to work separately from the backend.

## Consequences
- There are two deploys and one cross-origin setting (CORS on the backend for the Vercel origin).
- Contract drift between web and backend shows up as a build error, because the types are generated.
- Next.js is no longer on the cut list. Polish on the What changed screen is cut instead.
