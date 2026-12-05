/**
 * "Check a promo": understand a promo written in plain words, then check it against the seller's typical carts.
 * Money is integer rupiah. Fees are demo values (see docs/PLATFORM-RULES.md).
 *
 * Prototype: understandPromo is the keyword fallback (docs/ARCHITECTURE.md §6); the live app sends the text to the LLM with
 * the same output shape. checkPromo stands in for the CP-SAT query over a fixed set of cart types.
 */

export type PromoChannel = "shopee" | "tiktok" | "own_store";

export type Promo = {
  channel: PromoChannel;
  pct: number; // discount, whole percent
  cap_rp: number | null; // max discount per order
  minSpend_rp: number;
  exclude: string[]; // product classes left out of the promo
};

/** A phrase the AI recognised, with where it sits in the user's text (for the highlighter). */
export type Understood = { field: keyof Promo; label: string; value: string; span: [number, number] };

export type CartType = { id: string; label: string; classes: string[]; gross_rp: number; hpp_rp: number };

/** Kopi Senja's typical Shopee carts (demo values). */
export const cartTypes: CartType[] = [
  { id: "drip-sachet", label: "1 drip bag 5-pack + 1 sachet pack", classes: ["drip", "sachet"], gross_rp: 53_000, hpp_rp: 41_400 },
  { id: "drip-2", label: "2 drip bag 5-packs", classes: ["drip"], gross_rp: 70_000, hpp_rp: 55_000 },
  { id: "drip10-sachet", label: "1 drip bag 10-pack + 1 sachet pack", classes: ["drip", "sachet"], gross_rp: 84_000, hpp_rp: 53_900 },
  { id: "beans", label: "1 bag of beans (250g)", classes: ["beans"], gross_rp: 82_000, hpp_rp: 52_000 },
  { id: "coldbrew-2", label: "2 bottles of cold brew (1L)", classes: ["coldbrew"], gross_rp: 96_000, hpp_rp: 60_000 },
  { id: "beans-2", label: "2 bags of beans (250g)", classes: ["beans"], gross_rp: 164_000, hpp_rp: 104_000 },
  { id: "grinder", label: "1 hand grinder", classes: ["grinder"], gross_rp: 395_000, hpp_rp: 240_000 },
];

export const classLabel: Record<string, string> = { drip: "drip bags", sachet: "sachets", beans: "beans", coldbrew: "cold brew", grinder: "grinders" };

/** Fees per channel, applied to the price after the seller's voucher (demo values). */
function fees(channel: PromoChannel, base: number) {
  if (channel === "shopee")
    return [
      { label: "Admin fee 8%", amount_rp: -Math.floor((8 * base) / 100) },
      { label: "Free-shipping programme 5.5%", amount_rp: -Math.min(Math.floor((55 * base) / 1000), 40_000) },
      { label: "Processing fee", amount_rp: -1_250 },
    ];
  if (channel === "tiktok")
    return [
      { label: "Commission 6%", amount_rp: -Math.floor((6 * base) / 100) },
      { label: "Logistics fee", amount_rp: -Math.min(8_000, 40_000) },
    ];
  return [{ label: "Payment fee 2.9%", amount_rp: -Math.floor((29 * base) / 1000) }];
}

export type CartResult = {
  cart: CartType;
  eligible: boolean;
  discount_rp: number;
  net_rp: number;
  target_rp: number;
  ok: boolean;
  steps: { label: string; kind: "gross" | "discount" | "fee" | "cost"; amount_rp: number }[];
};

export function checkCart(promo: Promo, cart: CartType, targetPct = 10): CartResult {
  const eligible = cart.gross_rp >= promo.minSpend_rp && !cart.classes.some((c) => promo.exclude.includes(c));
  const raw = Math.floor((promo.pct * cart.gross_rp) / 100);
  const discount_rp = eligible ? Math.min(raw, promo.cap_rp ?? raw) : 0;
  const revenue = cart.gross_rp - discount_rp;
  const feeSteps = fees(promo.channel, revenue);
  const net_rp = revenue + feeSteps.reduce((s, f) => s + f.amount_rp, 0) - cart.hpp_rp;
  const target_rp = Math.floor((targetPct * revenue) / 100);
  return {
    cart,
    eligible,
    discount_rp,
    net_rp,
    target_rp,
    ok: !eligible || net_rp >= target_rp,
    steps: [
      { label: "Gross", kind: "gross", amount_rp: cart.gross_rp },
      ...(discount_rp ? [{ label: "Your voucher", kind: "discount" as const, amount_rp: -discount_rp }] : []),
      ...feeSteps.map((f) => ({ ...f, kind: "fee" as const })),
      { label: "Product cost (HPP)", kind: "cost", amount_rp: -cart.hpp_rp },
    ],
  };
}

export function checkPromo(promo: Promo, targetPct = 10) {
  const results = cartTypes.map((c) => checkCart(promo, c, targetPct));
  const failing = results.filter((r) => !r.ok).sort((a, b) => a.net_rp - a.target_rp - (b.net_rp - b.target_rp));
  return { results, failing, safe: failing.length === 0, worst: failing[0] ?? null };
}

export type Suggestion =
  | { kind: "minSpend"; value: number; promo: Promo }
  | { kind: "pct"; value: number | null; promo: Promo | null }
  | { kind: "exclude"; value: string[]; promo: Promo };

/** The smallest changes that make the promo safe, in the order a shop owner would try them. */
export function suggestFixes(promo: Promo, targetPct = 10): Suggestion[] {
  const out: Suggestion[] = [];

  const spends = [60_000, 70_000, 75_000, 80_000, 85_000, 90_000, 100_000, 120_000, 150_000].filter((v) => v > promo.minSpend_rp);
  const spend = spends.find((v) => checkPromo({ ...promo, minSpend_rp: v }, targetPct).safe);
  if (spend) out.push({ kind: "minSpend", value: spend, promo: { ...promo, minSpend_rp: spend } });

  const exclude = [...new Set(checkPromo(promo, targetPct).failing.flatMap((r) => r.cart.classes))].filter((c) => !promo.exclude.includes(c));
  const excluded = { ...promo, exclude: [...promo.exclude, ...exclude] };
  if (exclude.length && checkPromo(excluded, targetPct).safe && excluded.exclude.length < 4) out.push({ kind: "exclude", value: exclude, promo: excluded });

  const top = Math.min(promo.pct, 90); // inputs are clamped too; this keeps the search bounded either way
  const pcts = Array.from({ length: Math.max(top - 1, 0) }, (_, i) => top - 1 - i).filter((p) => p >= 5);
  const pct = pcts.find((p) => checkPromo({ ...promo, pct: p }, targetPct).safe) ?? null;
  out.push({ kind: "pct", value: pct, promo: pct ? { ...promo, pct } : null });

  return out;
}

/** Rupiah amounts as people write them: "Rp30rb", "50rb", "50.000", "50k", "1,5jt". */
function toRp(num: string, unit?: string) {
  const n = Number(num.replace(/\./g, "").replace(",", "."));
  const u = (unit ?? "").toLowerCase();
  return Math.round(u === "rb" || u === "ribu" || u === "k" ? n * 1_000 : u === "jt" || u === "juta" ? n * 1_000_000 : n);
}

/** Understand a promo written in plain Indonesian or English. Returns the promo and what was recognised where. */
export function understandPromo(text: string): { promo: Promo; understood: Understood[] } {
  const promo: Promo = { channel: "shopee", pct: 10, cap_rp: null, minSpend_rp: 0, exclude: [] };
  const understood: Understood[] = [];
  // "Rp30rb" · "30rb" · "50.000" (a plain number needs thousands dots or 4+ digits, so "15" in "15%" never matches)
  const amount = String.raw`(?:rp\.?\s?(?<a>[\d.,]+)\s*(?<au>rb|ribu|k|jt|juta)?|(?<b>[\d.,]+)\s*(?<bu>rb|ribu|k|jt|juta)\b|(?<c>\d{1,3}(?:\.\d{3})+|\d{4,}))`;
  const rpOf = (g: Record<string, string | undefined> = {}) => toRp(g.a ?? g.b ?? g.c ?? "0", g.au ?? g.bu);

  const pct = /(\d{1,2})\s?%/i.exec(text);
  if (pct) {
    promo.pct = Number(pct[1]);
    understood.push({ field: "pct", label: "Discount", value: `${promo.pct}%`, span: [pct.index, pct.index + pct[0].length] });
  }
  const cap = new RegExp(String.raw`(?:maks(?:imal)?\.?|max(?:imum)?|up to|hingga)\s*${amount}`, "i").exec(text);
  if (cap) {
    promo.cap_rp = rpOf(cap.groups);
    understood.push({ field: "cap_rp", label: "Max discount", value: `Rp${promo.cap_rp.toLocaleString("id-ID")}`, span: [cap.index, cap.index + cap[0].length] });
  }
  const min = new RegExp(String.raw`(?:min(?:imal|imum)?\.?\s*(?:belanja|spend|pembelian)?|di atas|above|over)\s*${amount}`, "i").exec(text);
  if (min) {
    promo.minSpend_rp = rpOf(min.groups);
    understood.push({ field: "minSpend_rp", label: "Minimum spend", value: `Rp${promo.minSpend_rp.toLocaleString("id-ID")}`, span: [min.index, min.index + min[0].length] });
  }
  const ch = /(shopee|tiktok(?:\s?shop)?|toko sendiri|own store|website|shopify)/i.exec(text);
  if (ch) {
    const w = ch[1].toLowerCase();
    promo.channel = w.startsWith("shopee") ? "shopee" : w.startsWith("tiktok") ? "tiktok" : "own_store";
    understood.push({ field: "channel", label: "Where", value: channelLabel[promo.channel], span: [ch.index, ch.index + ch[0].length] });
  }
  return { promo, understood };
}

export const channelLabel: Record<PromoChannel, string> = { shopee: "Shopee", tiktok: "TikTok Shop", own_store: "Own store" };

/** Write a promo back the way a seller would type it (Indonesian), e.g. to paste into Seller Centre. */
export function promoToText(p: Promo): string {
  const rb = (v: number) => (v % 1000 === 0 ? `Rp${v / 1000}rb` : `Rp${v.toLocaleString("id-ID")}`);
  const where = { shopee: "di Shopee", tiktok: "di TikTok Shop", own_store: "di toko sendiri" }[p.channel];
  const parts = [`Voucher toko ${p.pct}%`, p.cap_rp ? `maks ${rb(p.cap_rp)}` : "", p.minSpend_rp ? `min belanja ${rb(p.minSpend_rp)}` : "", where];
  const out = parts.filter(Boolean).join(" ");
  return p.exclude.length ? `${out}, kecuali ${p.exclude.map((c) => classLabel[c]).join(" dan ")}` : out;
}
