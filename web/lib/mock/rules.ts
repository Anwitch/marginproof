import type { Rule } from "../types";

// Source files, quoted exactly. Spans are computed from the quote so the text stays easy to edit.
const brief = `Promo Desember Kopi Senja

1. Voucher toko 15% maks Rp30rb, min belanja Rp50rb, berlaku di Shopee dan toko sendiri. Kuota 2.000, 1x per pembeli.
2. Flash sale FLASH20: diskon 20% untuk semua drip bag, 12–14 Desember.
3. Gratis ongkir untuk belanja di atas Rp150rb.
4. Poin loyalitas: 1 poin per Rp1.000, bisa dipakai sampai 20% dari total belanja.
5. Hadiah tumbler untuk 100 pembeli pertama.
6. Voucher toko TikTok 10% maks Rp50rb, tanpa minimum belanja.`;

const promos = `{
  "discounts": [
    { "code": "STORE10", "class": "order", "value": "10%", "combinesWith": { "productDiscounts": true, "orderDiscounts": true } },
    { "title": "VIP 5%", "class": "order", "customerSegment": "VIP", "value": "5%", "combinesWith": { "orderDiscounts": true } },
    { "title": "Bundle 2 bags 15%", "class": "product", "minQuantity": 2, "appliesTo": "beans", "value": "15%" },
    { "code": "SENJA20", "class": "product", "value": "20%", "combinesWith": { "orderDiscounts": true } }
  ]
}`;

const contract = `Kontrak Reseller — Kopi Senja × Kafe Teduh

Pasal 3. Rabat kuartalan 6% dari nilai bruto apabila total pembelian dalam satu kuartal melebihi Rp5.000.000.
Pasal 4. Tenaga penjual dapat memberikan diskon tambahan hingga 5% per pesanan.
Pasal 5. Pengiriman gratis untuk seluruh zona Jawa.`;

const library = `shopee_admin@2026-01-01 — Star seller, Food & Beverage: 8% of the price after seller-paid vouchers.
shopee_processing@2026-01-01 — Rp1.250 per completed order.
shopee_gox@2026-05-02 — 5.5% of (price − seller-paid vouchers), capped at Rp40.000.
tiktok_commission@2026-01-01 — 6% of the price after seller-paid vouchers.
tiktok_logistics@2026-05-01 — by volumetric weight, capped at Rp40.000 per item.
shopify_payments@2026-01-01 — 2.9% of the order total.
shopify_stacking@current — at most 5 product or order codes and 1 shipping code per order.
shopee_stacking@current — shop voucher + Shopee voucher + free-shipping voucher; whoever pays sets the fee base.`;

/** Who turned each source into rules: the AI (human language), code (structured files) or the platform library. */
export type SourceKind = "ai" | "code" | "library";

export const sourceFiles = {
  brief: { file: "promo_brief_desember.txt", label: "Your promo brief", kind: "ai" as SourceKind, text: brief },
  contract: { file: "contract_b2b.txt", label: "Café contract", kind: "ai" as SourceKind, text: contract },
  promos: { file: "Shopify discounts (imported)", label: "From Shopify", kind: "code" as SourceKind, text: promos },
  library: { file: "Marketplace fees (kept up to date by MarginProof)", label: "Marketplace fees", kind: "library" as SourceKind, text: library },
};
export type SourceKey = keyof typeof sourceFiles;
const files = sourceFiles;

/** What the AI proposes for a rule it could not pin down (shown on the Translate screen). */
export const aiSuggestions: Record<string, { sentence: string; from: string; to: string }> = {
  POINTS: {
    sentence: "Apply the 20% limit after vouchers, the way Shopify computes points redemptions.",
    from: "points_rp ≤ ⌊20%·total⌋ (base unclear)",
    to: "points_rp ≤ ⌊20%·(total − vouchers)⌋",
  },
};

function src(key: keyof typeof files, quote: string): Rule["source"] {
  const { file, text } = files[key];
  const start = text.indexOf(quote);
  if (start < 0) throw new Error(`Quote not found in ${file}: ${quote}`);
  return { file, text, span: [start, start + quote.length] };
}

export const rules: Rule[] = [
  { id: "V15", name: "Shop voucher 15%", channel: "shopee", status: "modelled", formal: "use ⇒ subtotal ≥ 50.000; disc = min(⌊15%·subtotal⌋, 30.000); seller-paid", source: src("brief", "Voucher toko 15% maks Rp30rb, min belanja Rp50rb, berlaku di Shopee dan toko sendiri") },
  { id: "FLASH20", name: "Flash sale drip bags", channel: "all", status: "modelled", formal: "class = drip_bag ⇒ disc = ⌊20%·line⌋; 12–14 Dec", source: src("brief", "Flash sale FLASH20: diskon 20% untuk semua drip bag, 12–14 Desember") },
  { id: "FREESHIP150", name: "Free shipping over Rp150k", channel: "own_store", status: "modelled", formal: "subtotal ≥ 150.000 ⇔ ship_free; seller pays zone rate", source: src("brief", "Gratis ongkir untuk belanja di atas Rp150rb") },
  { id: "POINTS", name: "Loyalty points", channel: "own_store", status: "needs_review", reason: "Unclear whether the 20% limit applies before or after vouchers.", formal: "points_rp ≤ ⌊20%·total⌋ (base unclear)", source: src("brief", "1 poin per Rp1.000, bisa dipakai sampai 20% dari total belanja") },
  { id: "GIFT100", name: "Tumbler for first 100 buyers", channel: "all", status: "not_modelled", reason: "Depends on order history, and the tumbler's cost is not in the catalogue.", formal: "—", source: src("brief", "Hadiah tumbler untuk 100 pembeli pertama") },
  { id: "TT10", name: "TikTok shop voucher 10%", channel: "tiktok", status: "modelled", formal: "disc = min(⌊10%·subtotal⌋, 50.000); seller-paid", source: src("brief", "Voucher toko TikTok 10% maks Rp50rb, tanpa minimum belanja") },
  { id: "STORE10", name: "Store-wide 10%", channel: "own_store", status: "modelled", formal: "order disc = ⌊10%·after_product⌋; combines: product, order", source: src("promos", `{ "code": "STORE10", "class": "order", "value": "10%", "combinesWith": { "productDiscounts": true, "orderDiscounts": true } }`) },
  { id: "VIP5", name: "VIP tier 5%", channel: "own_store", status: "modelled", formal: "tier = VIP ⇒ order disc = ⌊5%·after_order⌋", source: src("promos", `{ "title": "VIP 5%", "class": "order", "customerSegment": "VIP", "value": "5%", "combinesWith": { "orderDiscounts": true } }`) },
  { id: "BUNDLE2", name: "Buy 2 bags, get 15%", channel: "own_store", status: "modelled", formal: "q[beans] ≥ 2 ⇒ disc = ⌊15%·beans_lines⌋", source: src("promos", `{ "title": "Bundle 2 bags 15%", "class": "product", "minQuantity": 2, "appliesTo": "beans", "value": "15%" }`) },
  { id: "SENJA20", name: "Influencer code SENJA20", channel: "own_store", status: "modelled", formal: "product disc = ⌊20%·line⌋; combines: order", source: src("promos", `{ "code": "SENJA20", "class": "product", "value": "20%", "combinesWith": { "orderDiscounts": true } }`) },
  { id: "REBATE6", name: "Quarterly rebate 6%", channel: "b2b", status: "modelled", formal: "quarter_gross > 5.000.000 ⇒ rebate = ⌊6%·gross⌋", source: src("contract", "Rabat kuartalan 6% dari nilai bruto apabila total pembelian dalam satu kuartal melebihi Rp5.000.000") },
  { id: "REP5", name: "Sales rep discount", channel: "b2b", status: "modelled", formal: "rep_disc ≤ ⌊5%·order⌋", source: src("contract", "diskon tambahan hingga 5% per pesanan") },
  { id: "B2BSHIP", name: "Free shipping, Java zones", channel: "b2b", status: "modelled", formal: "zone ∈ Java ⇒ ship_free; seller pays weight rate", source: src("contract", "Pengiriman gratis untuk seluruh zona Jawa") },
  { id: "SHP-ADMIN", name: "Shopee admin fee", channel: "shopee", status: "modelled", formal: "fee = ⌊8%·(price − seller vouchers)⌋", source: src("library", "Star seller, Food & Beverage: 8% of the price after seller-paid vouchers") },
  { id: "SHP-PROC", name: "Shopee processing fee", channel: "shopee", status: "modelled", formal: "fee = 1.250 per order", source: src("library", "Rp1.250 per completed order") },
  { id: "SHP-GOX", name: "Free-shipping programme fee", channel: "shopee", status: "modelled", formal: "fee = min(⌊5.5%·(price − seller vouchers)⌋, 40.000)", source: src("library", "5.5% of (price − seller-paid vouchers), capped at Rp40.000") },
  { id: "TT-COMM", name: "TikTok commission", channel: "tiktok", status: "modelled", formal: "fee = ⌊6%·(price − seller vouchers)⌋", source: src("library", "6% of the price after seller-paid vouchers") },
  { id: "TT-LOGI", name: "TikTok logistics fee", channel: "tiktok", status: "modelled", formal: "fee = min(rate(vol_weight), 40.000·qty)", source: src("library", "by volumetric weight, capped at Rp40.000 per item") },
  { id: "SPY-PAY", name: "Payment processing", channel: "own_store", status: "modelled", formal: "fee = ⌊2.9%·order_total⌋", source: src("library", "2.9% of the order total") },
  { id: "SPY-CODES", name: "Code limit", channel: "own_store", status: "modelled", formal: "Σ product/order codes ≤ 5; shipping codes ≤ 1", source: src("library", "at most 5 product or order codes and 1 shipping code per order") },
  { id: "SHP-STACK", name: "Shopee voucher stacking", channel: "shopee", status: "modelled", formal: "shop + platform + shipping voucher; payer sets fee base", source: src("library", "shop voucher + Shopee voucher + free-shipping voucher; whoever pays sets the fee base") },
];
