import type { SafePriceRow } from "../types";

// current_rp = list price today; safe_rp = lowest price that keeps net margin ≥ 10% under every allowed voucher combination.
export const safePrices: SafePriceRow[] = [
  { sku: "BN-250-GAYO", name: "Gayo beans 250g", cls: "Beans 250g", prices: { own_store: { current_rp: 78_000, safe_rp: 71_000 }, shopee: { current_rp: 82_000, safe_rp: 79_500 }, tiktok: { current_rp: 82_000, safe_rp: 76_000 } } },
  { sku: "BN-250-TORAJA", name: "Toraja beans 250g", cls: "Beans 250g", prices: { own_store: { current_rp: 85_000, safe_rp: 74_500 }, shopee: { current_rp: 89_000, safe_rp: 83_000 }, tiktok: { current_rp: 89_000, safe_rp: 80_500 } } },
  { sku: "BN-1KG-HOUSE", name: "House blend 1kg", cls: "Beans 1kg", prices: { own_store: { current_rp: 245_000, safe_rp: 228_000 }, shopee: { current_rp: 255_000, safe_rp: 251_000, scanned: true }, tiktok: { current_rp: 255_000, safe_rp: 262_000 } } },
  { sku: "DRP-05", name: "Drip bag 5-pack", cls: "Drip bags", prices: { own_store: { current_rp: 35_000, safe_rp: 31_500 }, shopee: { current_rp: 35_000, safe_rp: 39_000 }, tiktok: { current_rp: 36_000, safe_rp: 34_000 } } },
  { sku: "DRP-10", name: "Drip bag 10-pack", cls: "Drip bags", prices: { own_store: { current_rp: 65_000, safe_rp: 58_000 }, shopee: { current_rp: 66_000, safe_rp: 64_500 }, tiktok: { current_rp: 66_000, safe_rp: 62_000 } } },
  { sku: "SCH-10", name: "Sachet 10-pack", cls: "Sachets", prices: { own_store: { current_rp: 18_000, safe_rp: 16_500 }, shopee: { current_rp: 18_000, safe_rp: 19_500 }, tiktok: { current_rp: 19_000, safe_rp: 18_500 } } },
  { sku: "CB-1L", name: "Cold brew 1L", cls: "Cold brew", prices: { own_store: { current_rp: 45_000, safe_rp: 49_500 }, shopee: { current_rp: 48_000, safe_rp: 47_000 }, tiktok: { current_rp: 48_000, safe_rp: 46_000 } } },
  { sku: "CB-250", name: "Cold brew 250ml", cls: "Cold brew", prices: { own_store: { current_rp: 16_000, safe_rp: 15_500 }, shopee: { current_rp: 17_000, safe_rp: 17_500 }, tiktok: { current_rp: 17_000, safe_rp: 16_500 } } },
  { sku: "GR-HAND", name: "Hand grinder", cls: "Grinders", prices: { own_store: { current_rp: 385_000, safe_rp: 352_000 }, shopee: { current_rp: 395_000, safe_rp: 371_000 }, tiktok: { current_rp: 385_000, safe_rp: 468_000 } } },
  { sku: "GR-BRUSH", name: "Grinder brush", cls: "Grinders", prices: { own_store: { current_rp: 18_000, safe_rp: 18_000 }, shopee: { current_rp: 19_000, safe_rp: 17_500 }, tiktok: { current_rp: 19_000, safe_rp: 21_000 } } },
  { sku: "BG-V60", name: "V60 dripper", cls: "Brewing gear", prices: { own_store: { current_rp: 120_000, safe_rp: 104_000 }, shopee: { current_rp: 125_000, safe_rp: 118_000 }, tiktok: { current_rp: 125_000, safe_rp: 121_500 } } },
  { sku: "MR-TOTE", name: "Kopi Senja tote", cls: "Merchandise", prices: { own_store: { current_rp: 89_000, safe_rp: 61_000 }, shopee: { current_rp: 92_000, safe_rp: 68_000 }, tiktok: { current_rp: 92_000, safe_rp: 66_500 } } },
];
