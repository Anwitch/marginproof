import type { Fix, GoldenCart } from "../types";

export const fixes: Fix[] = [
  { id: "v15-min", sentence: "Raise the V15 minimum spend on Shopee from Rp50.000 to Rp85.000", closes: [1], cost: "Low cost" },
  { id: "senja20-combine", sentence: "Stop SENJA20 combining with the store-wide 10% discount", closes: [2], cost: "Low cost" },
  { id: "papua-threshold", sentence: "Raise the free-shipping threshold for Papua to Rp250.000", closes: [3], cost: "Medium cost" },
  { id: "rep-cap", sentence: "Cap the B2B rep discount at 2% when the quarterly rebate applies", closes: [4], cost: "Medium cost" },
  { id: "tiktok-floor", sentence: "Set a TikTok Shop price floor of Rp468.000 for the hand grinder", closes: [5], cost: "Medium cost" },
  { id: "drop-senja20", sentence: "Remove the SENJA20 code entirely", closes: [2], cost: "Low cost", breaks: "G1" },
];

/** Selected when the screen opens: the cheapest set that closes every leak and keeps every golden cart. */
export const recommendedFixes = ["v15-min", "senja20-combine", "papua-threshold", "rep-cap", "tiktok-floor"];

export const goldenCarts: GoldenCart[] = [
  { id: "G1", cart: "VIP buys 2 bags of beans with SENJA20", expect: "Still gets 20% off the product" },
  { id: "G2", cart: "Rp160.000 order shipped to Java", expect: "Free shipping still applies" },
  { id: "G3", cart: "Rp100.000 beans order on Shopee with V15", expect: "V15 still applies" },
];

/** Leak 5 (TikTok grinder after the cap rise): revenue Rp346.500, target Rp34.650, net −Rp54.290 → Rp88.940 below the rule. */
export const leak5 = { id: 5, channel: "tiktok" as const, label: "Leak 5 · TikTok Shop", below_rp: 88_940 };
