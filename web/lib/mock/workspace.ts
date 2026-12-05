import type { Channel, ChannelId } from "../types";
import { findings } from "./findings";

export const seller = {
  name: "Kopi Senja",
  initials: "KS",
  kind: "Demo seller",
  products: 60,
  classes: 8,
  sources: 4,
};

export const channels: Channel[] = [
  { id: "own_store", name: "Own store", tier: "Shopify-style checkout", feeSchedules: ["shopify_stacking@current", "shopify_payments@2026-01-01"] },
  { id: "shopee", name: "Shopee", tier: "Star seller", feeSchedules: ["shopee_admin@2026-01-01", "shopee_gox@2026-05-02", "shopee_processing@2026-01-01"] },
  { id: "tiktok", name: "TikTok Shop", tier: "Standard seller", feeSchedules: ["tiktok_commission@2026-01-01", "tiktok_logistics@2026-05-01"] },
  { id: "b2b", name: "B2B · Kafe Teduh", tier: "Reseller contract", feeSchedules: ["contract_b2b@2026-10-01"] },
];

export const channelName = (id: ChannelId) => channels.find((c) => c.id === id)?.name.split(" · ")[0] ?? id;

export const marginRules = ["Net margin ≥ 10%", "B2B net margin ≥ 6%"];

/** Simulated solver time per channel, in seconds (drives the "running" animation). */
export const runTimes: Record<ChannelId, number> = { own_store: 1.9, shopee: 2.4, tiktok: 1.2, b2b: 1.3 };

export const campaign = {
  worst_rp: -12_480_000,
  label: "Desember campaign · 2.000 vouchers",
};

export const evidence = { agree: 412, total: 412, searchSeconds: 6.8 };

/** Exact claim wording: never "safe", "100%" or "guaranteed". */
export const claimCopy = {
  idle: { line: "Not checked yet", sub: "Run a margin check to start.", tone: "inactive" },
  running: { line: "Checking every cart…", sub: "4 channels", tone: "info" },
  leaks: { line: "Leaks remain", sub: `${findings.length} confirmed by checkout`, tone: "loss" },
  clean: { line: "No leak within the modelled rules", sub: `${evidence.agree} of ${evidence.total} edge-case carts agree`, tone: "safe" },
} as const;

/**
 * Mandatory seller fees on a typical Rp100.000 order, as % of the order, by month (demo values).
 * Steps: Shopee admin fee rise (Jan), Shopee GOX revision (2 May), TikTok logistics fee (1 May) and its cap rise (18 May).
 */
export const feeTimeline = [
  { month: "Dec '25", shopee: 10.8, tiktok: 6.0 },
  { month: "Jan", shopee: 13.0, tiktok: 6.0 },
  { month: "Feb", shopee: 13.0, tiktok: 6.0 },
  { month: "Mar", shopee: 13.0, tiktok: 6.0 },
  { month: "Apr", shopee: 13.0, tiktok: 6.0 },
  { month: "May", shopee: 14.5, tiktok: 9.5 },
  { month: "Jun", shopee: 14.5, tiktok: 10.0 },
  { month: "Jul", shopee: 14.5, tiktok: 10.0 },
  { month: "Aug", shopee: 14.5, tiktok: 10.0 },
  { month: "Sep", shopee: 14.5, tiktok: 10.0 },
  { month: "Oct", shopee: 14.5, tiktok: 10.0 },
  { month: "Nov", shopee: 14.5, tiktok: 10.0 },
  { month: "Dec", shopee: 14.5, tiktok: 10.0 },
];

/** Fee events drawn as markers on the timeline. */
export const feeEvents = [
  { month: "Jan", label: "Shopee admin fee" },
  { month: "May", label: "GOX + TikTok logistics" },
];

/** The seller's own cost spreadsheet, as the AI matched it (Setup step 2). */
export const costSheet = {
  file: "harga-modal-desember.xlsx",
  rows: 60,
  columns: [
    { theirs: "nama_produk", sample: "Gayo beans 250g", field: "Product name", confidence: "high" },
    { theirs: "SKU", sample: "BN-250-GAYO", field: "SKU", confidence: "high" },
    { theirs: "Harga Modal", sample: "52.000", field: "Product cost (HPP)", confidence: "high" },
    { theirs: "berat (gr)", sample: "260", field: "Weight (g)", confidence: "high" },
    { theirs: "kategori", sample: "Kopi biji", field: "Category", confidence: "medium" },
    { theirs: "stok", sample: "48", field: "Skip", confidence: "high" },
  ],
  fields: ["Product name", "SKU", "Product cost (HPP)", "Weight (g)", "Category", "List price", "Skip"],
};

/** Where the seller sells (Setup step 1). */
export const salesChannels = [
  { id: "shopify", name: "Shopify", what: "Your own store", imported: "12 discounts · 60 products", mark: "S", color: "#5e8e3e", connected: true },
  { id: "shopee", name: "Shopee", what: "Star seller", imported: "4 vouchers · fee tier", mark: "S", color: "#ee4d2d", connected: true },
  { id: "tiktok", name: "TikTok Shop", what: "Standard seller", imported: "2 vouchers · fee tier", mark: "T", color: "#14161c", connected: true },
  { id: "tokopedia", name: "Tokopedia", what: "Not connected yet", imported: "3 vouchers · fee tier", mark: "T", color: "#03ac0e", connected: false },
];

export const outsidePromoSample =
  "Promo Desember: voucher toko 15% maks Rp30rb min belanja Rp50rb di Shopee. Flash sale FLASH20 diskon 20% semua drip bag 12–14 Des. Gratis ongkir untuk belanja di atas Rp150rb.";
