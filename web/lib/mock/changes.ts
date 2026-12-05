import type { Change } from "../types";

export const changes: Change[] = [
  {
    id: "tiktok-logistics",
    name: "TikTok Shop logistics fee cap",
    kind: "Fee update",
    date: "18 May 2026",
    from: "tiktok_logistics@2026-05-01",
    to: "tiktok_logistics@2026-05-18",
    counts: { tiktok: 1, shopee: 0, own_store: 0, b2b: 0 },
    impact: [
      { product: "Hand grinder", before: 13.2, after: -15.7 },
      { product: "V60 dripper", before: 16.4, after: 11.9 },
      { product: "House blend 1kg", before: 14.8, after: 10.6 },
      { product: "Grinder brush", before: 18.0, after: 12.1 },
    ],
    newLeaks: [
      {
        title: "Grinders with the TikTok shop voucher",
        channel: "tiktok",
        cart: ["1× Hand grinder", "TT10"],
        beforePct: 13.2,
        afterPct: -15.7,
        reason: "The logistics fee cap rose from Rp40.000 to Rp650.000 per item. A 7 kg volumetric grinder now pays Rp140.000.",
      },
    ],
  },
  {
    id: "shopee-gox",
    name: "Shopee free-shipping programme fee",
    kind: "Fee update",
    date: "2 May 2026",
    from: "shopee_gox@2026-01-01",
    to: "shopee_gox@2026-05-02",
    counts: { shopee: 0, tiktok: 0, own_store: 0, b2b: 0 },
    impact: [
      { product: "Gayo beans 250g", before: 15.1, after: 13.4 },
      { product: "House blend 1kg", before: 13.9, after: 12.2 },
      { product: "Drip bag 10-pack", before: 12.6, after: 10.9 },
      { product: "Cold brew 1L", before: 12.8, after: 11.1 },
    ],
    newLeaks: [],
  },
  {
    id: "flash20-shopee",
    name: "Run FLASH20 on Shopee too",
    kind: "New promo",
    date: "12 Dec 2026",
    from: "promos@current",
    to: "promos@flash20-shopee",
    counts: { shopee: 1, own_store: 0, tiktok: 0, b2b: 0 },
    impact: [
      { product: "Drip bag 5-pack", before: 11.4, after: -9.8 },
      { product: "Drip bag 10-pack", before: 14.2, after: 10.4 },
    ],
    newLeaks: [
      {
        title: "Drip bags with FLASH20 and V15",
        channel: "shopee",
        cart: ["2× Drip bag 5-pack", "FLASH20", "V15"],
        beforePct: 11.4,
        afterPct: -9.8,
        reason: "FLASH20 and V15 are both seller-paid, so they stack, and the admin and programme fees still apply to what remains.",
      },
    ],
  },
];

/** A fee announcement as sellers receive it (WhatsApp, email, news), for the "paste an announcement" box. */
export const announcementSample =
  "Info Seller TikTok Shop: mulai 18 Mei 2026 batas maksimal biaya logistik naik dari Rp40.000 menjadi Rp650.000 per produk untuk semua kategori.";

/**
 * Prototype: keyword stand-in for the AI reading an announcement; the live app sends the text to the LLM, which returns
 * the platform, the fee, old → new values and the date, each quoting its words.
 */
export function readAnnouncement(text: string) {
  const t = text.toLowerCase();
  const changeId: string | null = t.includes("tiktok")
    ? "tiktok-logistics"
    : t.includes("flash")
      ? "flash20-shopee"
      : t.includes("shopee") && /gratis ongkir|free.?shipping|gox|xtra/.test(t)
        ? "shopee-gox"
        : null; // not a change we track: say so instead of guessing
  const spans = [/tiktok shop|shopee|tokopedia/i, /\d{1,2}\s+(mei|may|januari|juni|juli|desember|des)\s+\d{4}/i, /dari\s+rp[\d.]+/i, /menjadi\s+rp[\d.]+/i, /biaya\s+\w+/i]
    .map((re) => re.exec(text))
    .filter((m): m is RegExpExecArray => !!m)
    .map((m) => [m.index, m.index + m[0].length] as [number, number]);
  return { changeId, spans };
}
