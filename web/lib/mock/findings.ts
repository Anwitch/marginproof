import type { Finding } from "../types";

const curl = (channel: string, items: string, codes: string) =>
  `curl -X POST http://localhost:8000/oracle/settlement/estimate \\
  -H 'Content-Type: application/json' \\
  -d '{"channel":"${channel}","items":[${items}],"codes":[${codes}]}'`;

// Explanations are AI-written templates; {tokens} are filled from the solver (lib/explain.ts).
// Listed in leak order. Every number is integer rupiah; the test in lib/format.test.ts checks the maths.
export const findings: Finding[] = [
  {
    id: 1,
    channel: "shopee",
    rule: "Net margin ≥ 10%",
    targetPct: 10,
    cart: ["1× Drip bag 5-pack", "1× Sachet 10-pack", "V15"],
    steps: [
      { label: "Gross", kind: "gross", amount_rp: 53_000 },
      { label: "V15 voucher (seller)", kind: "discount", amount_rp: -7_950 },
      { label: "Admin fee 8%", kind: "fee", amount_rp: -3_604 },
      { label: "Free-shipping programme 5.5%", kind: "fee", amount_rp: -2_477 },
      { label: "Processing fee", kind: "fee", amount_rp: -1_250 },
      { label: "Product cost (HPP)", kind: "cost", amount_rp: -41_400 },
    ],
    explanation: {
      en: "The V15 voucher {V15 voucher (seller)} and the free-shipping programme fee {Free-shipping programme 5.5%} both land on a cheap two-item cart, and the processing fee {Processing fee} is fixed, so this order loses {net}.",
      id: "Voucher V15 {V15 voucher (seller)} dan biaya program gratis ongkir {Free-shipping programme 5.5%} sama-sama mengenai keranjang murah berisi dua barang, dan biaya proses {Processing fee} bersifat tetap, sehingga pesanan ini rugi {net}.",
    },
    curl: curl("shopee", `{"sku":"DRP-05","qty":1},{"sku":"SCH-10","qty":1}`, `"V15"`),
  },
  {
    id: 2,
    channel: "own_store",
    rule: "Net margin ≥ 10%",
    targetPct: 10,
    cart: ["2× Cold brew 1L", "SENJA20", "STORE10", "VIP tier"],
    steps: [
      { label: "Gross", kind: "gross", amount_rp: 90_000 },
      { label: "SENJA20 (product)", kind: "discount", amount_rp: -18_000 },
      { label: "Store-wide 10%", kind: "discount", amount_rp: -7_200 },
      { label: "VIP 5%", kind: "discount", amount_rp: -3_240 },
      { label: "Payment fee 2.9%", kind: "fee", amount_rp: -1_785 },
      { label: "Product cost (HPP)", kind: "cost", amount_rp: -67_000 },
    ],
    explanation: {
      en: "SENJA20 {SENJA20 (product)} and the store-wide 10% {Store-wide 10%} were both set to combine, and the VIP discount {VIP 5%} stacks on top. Cold brew sells at a {discountPct} discount, so the order loses {net}.",
      id: "SENJA20 {SENJA20 (product)} dan diskon toko 10% {Store-wide 10%} sama-sama diatur bisa digabung, lalu diskon VIP {VIP 5%} ikut menumpuk. Cold brew terjual dengan diskon {discountPct}, sehingga pesanan ini rugi {net}.",
    },
    curl: curl("own_store", `{"sku":"CB-1L","qty":2}`, `"SENJA20","STORE10"`),
  },
  {
    id: 3,
    channel: "own_store",
    rule: "Net margin ≥ 10%",
    targetPct: 10,
    cart: ["2× Beans 250g", "1× Grinder brush", "Bundle 2 bags 15%", "Free shipping · Papua"],
    steps: [
      { label: "Gross", kind: "gross", amount_rp: 174_000 },
      { label: "Bundle 15%", kind: "discount", amount_rp: -23_400 },
      { label: "Payment fee 2.9%", kind: "fee", amount_rp: -4_367 },
      { label: "Shipping to Papua", kind: "shipping", amount_rp: -70_000 },
      { label: "Product cost (HPP)", kind: "cost", amount_rp: -85_000 },
    ],
    explanation: {
      en: "An Rp18.000 grinder brush lifts the cart just over Rp150.000, which unlocks free shipping to Papua. You pay the shipping {Shipping to Papua}, so the order loses {net}.",
      id: "Sikat grinder Rp18.000 membuat keranjang sedikit di atas Rp150.000 sehingga gratis ongkir ke Papua berlaku. Anda menanggung ongkir {Shipping to Papua}, sehingga pesanan ini rugi {net}.",
    },
    curl: curl("own_store", `{"sku":"BN-250","qty":2},{"sku":"GR-BRUSH","qty":1}`, `"BUNDLE2"`),
  },
  {
    id: 4,
    channel: "b2b",
    rule: "B2B net margin ≥ 6%",
    targetPct: 6,
    cart: ["24× Beans 1kg", "Rep discount 5%", "Quarterly rebate 6%", "Free shipping · Java"],
    steps: [
      { label: "Gross", kind: "gross", amount_rp: 5_040_000 },
      { label: "Rep discount 5%", kind: "discount", amount_rp: -252_000 },
      { label: "Quarterly rebate 6%", kind: "rebate", amount_rp: -302_400 },
      { label: "Shipping 24 kg", kind: "shipping", amount_rp: -96_000 },
      { label: "Product cost (HPP)", kind: "cost", amount_rp: -4_272_000 },
    ],
    explanation: {
      en: "The order is just over Rp5.000.000, so the quarterly rebate {Quarterly rebate 6%} applies on top of the rep's discount {Rep discount 5%} and free shipping {Shipping 24 kg}. Net margin falls to {margin}, against a 6% rule.",
      id: "Pesanan sedikit di atas Rp5.000.000 sehingga rabat kuartalan {Quarterly rebate 6%} berlaku di atas diskon sales {Rep discount 5%} dan gratis ongkir {Shipping 24 kg}. Margin bersih turun ke {margin}, padahal aturannya 6%.",
    },
    curl: curl("b2b", `{"sku":"BN-1KG","qty":24}`, `"REP5"`),
  },
  {
    id: 5,
    channel: "tiktok",
    rule: "Net margin ≥ 10%",
    targetPct: 10,
    cart: ["1× Hand grinder", "TT10"],
    steps: [
      { label: "Gross", kind: "gross", amount_rp: 385_000 },
      { label: "TT10 voucher (seller)", kind: "discount", amount_rp: -38_500 },
      { label: "Commission 6%", kind: "fee", amount_rp: -20_790 },
      { label: "Logistics fee (7 kg)", kind: "fee", amount_rp: -140_000 },
      { label: "Product cost (HPP)", kind: "cost", amount_rp: -240_000 },
    ],
    explanation: {
      en: "Since TikTok Shop raised its logistics cap on 18 May, a 7 kg grinder pays a logistics fee of {Logistics fee (7 kg)}. With your voucher {TT10 voucher (seller)} and the commission {Commission 6%} on top, the order ends at {net}.",
      id: "Sejak TikTok Shop menaikkan batas biaya logistik pada 18 Mei, grinder 7 kg kena biaya logistik {Logistics fee (7 kg)}. Ditambah voucher Anda {TT10 voucher (seller)} dan komisi {Commission 6%}, pesanan ini berakhir di {net}.",
    },
    curl: curl("tiktok", `{"sku":"GR-HAND","qty":1}`, `"TT10"`),
  },
];
