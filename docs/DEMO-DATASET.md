# Demo dataset: "Kopi Senja"

Kopi Senja is a made-up coffee seller on realistic Indonesian channels. It has five planted leaks and one real-style fee change. **Every planted leak needs three or more rules to interact.** That is why random testing and a single AI prompt struggle to find them, and it is what makes the scoreboard meaningful.

The files are in `data/demo_kopi_senja/`.

## The seller

| Item | Detail |
|---|---|
| Channels | Own Shopify-style store, Shopee (Star seller), TikTok Shop, and one B2B café reseller contract |
| Products | 60 SKUs in 8 classes: beans 250g, beans 1kg, drip bags, sachets, cold brew, grinders, brewing gear, merchandise. Each has HPP, weight and a price per channel |
| Promos (12) | Store-wide 10%; VIP tier 5%; bundle "buy 2 bags get 15%"; influencer code SENJA20; shop voucher V15 (15%, cap Rp30k, min Rp50k); free shipping over Rp150k; flash sale FLASH20; loyalty points; Shopee shop voucher; TikTok shop voucher (and the platform vouchers modelled as platform-paid) |
| B2B contract (text) | 6% quarterly rebate when gross > Rp5,000,000; sales rep may give up to 5% extra; free shipping to Java zones |
| Fee tables | Simplified Shopee and TikTok Shop schedules, labelled as demo values, with before and after versions ([PLATFORM-RULES.md](PLATFORM-RULES.md)) |
| Margin rules | Net margin ≥ 10% on every order; B2B ≥ 6% |

## The five planted leaks

The margins below are the design targets. The answer key (below) holds the real numbers.

| # | Name | Channel | Rules that interact | Target margin | Found by |
|---|---|---|---|---|---|
| 1 | Shopee cheap-item trap | Shopee | V15 + a 1 drip pack + 1 sachet cart (just reaching min spend) + GOX fee + Rp1,250 processing fee | ≈ −8% | Verify |
| 2 | Shopify double stacking | Own store | SENJA20 (product) and store-wide 10% (order) both set to combine by mistake, plus the VIP tier, on low-margin cold brew (37% effective discount) | ≈ −12% | Verify |
| 3 | Free-shipping add-on | Own store | A grinder accessory pushes the cart just over Rp150k, which unlocks free shipping to a far zone (Papua weight band), plus the bundle discount | ≈ −5% | Verify |
| 4 | B2B stacking | B2B | Quarterly rebate trigger + 5% rep discount + free shipping, on a heavy 1kg-bean order just over Rp5M | ≈ 2% (rule ≥ 6%) | Verify |
| 5 | TikTok Shop cap change | TikTok Shop | Logistics-fee cap rise (`tiktok_logistics@2026-05-18`) + TikTok shop voucher, on grinders. **This leak does not exist under the old version** | ≈ −15% | What changed only |

## Golden carts (Fix studio)

| Id | Cart | Must keep |
|---|---|---|
| G1 | A VIP buying 2 bags of beans with SENJA20 | 20% off the product |
| G2 | An order over Rp150k shipped to a Java zone | Free shipping |
| G3 | A Rp100k beans order on Shopee with V15 | The V15 discount applies |

## Answer key

The answer key is the truth that MarginProof and every baseline are scored against. It must come from the **oracle**, never from the solver.

1. Enumerate every cart up to a small bound (each class qty ≤ Qmax, every valid code set, every tier and zone), separately for each channel and fee version.
2. Price each cart with the oracle.
3. For each planted leak, record:
   - the true worst-case loss per order;
   - the minimal losing cart (fewest items, then fewest codes);
   - whether it exists under the old fee version, and under the new one.
4. Store the result as `data/demo_kopi_senja/answer_key.json`, with the oracle version and the enumeration bounds.

Re-generate the key whenever the data, the oracle or a fee version changes.
