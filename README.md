# MarginProof

> Every voucher, every fee change, every cart, checked before you publish.

Sellers on more than one channel lose money on orders they never meant to subsidise. A customer's price comes from the store's discount engine, while the seller's fees come from the marketplace's rules. On top of that sit product costs and B2B contract terms. Each is configured separately, and nobody checks what happens when they all apply to the same order.

The problem is global, and right now it is most visible in Southeast Asia. In Indonesia in 2026, Shopee and TikTok Shop changed seller fees several times, and any one of those changes can quietly turn a profitable voucher into a losing one. MarginProof starts there. Its platform rules library is built so that more platforms (Tokopedia, Lazada, then Amazon, eBay and Mercado Libre) can be added later.

MarginProof turns all of these rules into one exact model and searches **every possible cart** for orders that break the seller's margin rule.

**Status:** the web prototype is live in [`web/`](web/) with demo data; the solver and checkout backend come next.

## Try the prototype

```bash
cd web
npm install
npm run dev     # http://localhost:3000
npm test        # margin maths, promo reading and explanation checks
```

What to try, in order:

1. **Home** → type a promo idea, or click an example, e.g. *"Voucher toko 15% maks Rp30rb, min belanja Rp50rb di Shopee"*.
2. **Check a promo** → the AI highlights what it understood, the margin engine checks 7 kinds of carts against Shopee fees, and you get the losing order, why it loses, and fixes that are re-checked to pass your 10% rule (one click to apply).
3. **Losing orders** → confirmed leaks with a price-and-fee waterfall. Hover a number in the AI explanation to light up its bar.
4. **Fee changes** → paste a marketplace fee announcement; the AI turns it into a change and shows only the new leaks.
5. **Fix studio** → pick fixes, keep the promos you want ("golden carts"), and re-check to reach *"No leak within the modelled rules"*.
6. **Connections** and **Your promos** → setup without file formats: connect shops, drop any cost spreadsheet (the AI matches its columns), see every rule traced to its source.

All numbers are integer rupiah. In the prototype, the AI reading is a keyword fallback and the solver runs are simulated; both are clearly marked in the code.

## What it does

| | Feature | Result |
|---|---|---|
| F1 | **Rules map** | Promos, marketplace fees, product costs (HPP) and contract text become one typed model. Each rule links back to its source text. |
| F2 | **Leak search** | Finds every cart that breaks a margin rule (e.g. net margin ≥ 10%) and confirms it on an independent checkout. |
| F3 | **Worst case and minimal exploit** | The largest loss per order, and the smallest losing cart, which is the one a bargain hunter finds first. |
| F4 | **Safe minimum price** | The lowest safe list price per SKU per channel, under every allowed voucher combination. |
| F5 | **What changed** | Apply a marketplace fee update or a promo edit, and see only the new leaks it creates. |
| F6 | **Campaign worst case** | The maximum total loss of a campaign, given quotas and per-customer limits. |
| F7 | **Fix studio** | The smallest rule change that closes every leak while keeping the promos you want, then re-checked. |

## How it works

```
 promos · fees · HPP · contracts
              │
              ▼
   ┌──────────────────┐
   │ 1 Import         │  promos, fee versions, catalogue with costs, contracts
   │ 2 Translate      │  code parses files; AI translates text, with source quotes
   │ 3 Build          │  one integer-rupiah CP-SAT model per channel
   │ 4 Search         │  leak · worst case · minimal exploit · safe price · what changed
   │ 5 Confirm        │  every leaking cart replayed on an independent checkout (±Rp1)
   │ 6 Agree          │  edge-case carts must match before any "no leak" claim
   │ 7 Fix            │  smallest rule change that keeps the golden carts, re-checked
   │ 8 Report         │  findings in Rp · safe prices · what changed · evidence
   └──────────────────┘
```

Two loops keep it honest. A checkout mismatch at step 5 goes back to step 2 for repair, and every fix at step 7 is re-checked until no leak remains.

- **The solver and the checkout decide what is true.** The AI only translates rules and explains results. It never does arithmetic.
- **Leaks are confirmed independently.** A leak is shown as confirmed only after a separately written checkout reproduces it.
- **Claims say exactly what was checked.** MarginProof never claims "100% safe". It says **"No leak within the modelled rules"**, and reports how many edge-case carts the model and the checkout agreed on.

## Tech stack

| Layer | Choice |
|---|---|
| Model | Python 3.11, Pydantic v2 |
| Solver | Google OR-Tools CP-SAT |
| Backend | FastAPI, SQLite |
| AI | Claude (structured output), with a response cache |
| Front end | Next.js 16, Tailwind v4, Recharts (shadcn/ui chart pattern), Radix UI, Motion |
| Tests | pytest, Hypothesis |

## Repository

| Path | Contents |
|---|---|
| [`web/`](web/) | Web prototype: Next.js app, design tokens, UI kit, demo data and the promo checker |
| `backend/src/marginproof/` | *Next:* commerce model and platform library, CP-SAT solver, verification, AI, API |
| `backend/src/oracle/` | *Next:* independent sandbox checkout and settlement |
| `backend/baselines/` | *Next:* random fuzzing, property-based testing and LLM-only baselines |
| `data/demo_kopi_senja/` | *Next:* demo seller dataset (the prototype's copy lives in `web/lib/mock/`) |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Model, solver queries, oracle, API, data |
| [`docs/PLATFORM-RULES.md`](docs/PLATFORM-RULES.md) | Versioned Shopify, Shopee and TikTok Shop rules |
| [`docs/DEMO-DATASET.md`](docs/DEMO-DATASET.md) | "Kopi Senja": the demo seller and its 5 planted leaks |
| [`docs/TESTING.md`](docs/TESTING.md) | Tests, baselines and metrics |
| [`docs/adr/`](docs/adr/) | Key design decisions |

## Demo data

The demo seller, Kopi Senja, is made up. The fee *structures* follow the changes Indonesian marketplaces published in 2026. The fee *numbers* are simplified, and are labelled as demo values wherever they appear.

## Results

Results against the baselines will be published here after the run.
