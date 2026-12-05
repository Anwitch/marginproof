// Shapes mirror the planned API contract: money is integer rupiah (`_rp`).

export type ChannelId = "own_store" | "shopee" | "tiktok" | "b2b";
export type Tone = "loss" | "safe" | "review" | "inactive" | "info";

export type Channel = {
  id: ChannelId;
  name: string;
  tier: string;
  feeSchedules: string[];
};

export type RuleStatus = "modelled" | "needs_review" | "not_modelled";

export type Rule = {
  id: string;
  name: string;
  channel: ChannelId | "all";
  formal: string;
  status: RuleStatus;
  reason?: string;
  source: { file: string; text: string; span: [number, number] };
};

export type StepKind = "gross" | "discount" | "fee" | "shipping" | "rebate" | "cost";
export type WaterfallStep = { label: string; kind: StepKind; amount_rp: number };

export type Finding = {
  id: number;
  channel: ChannelId;
  rule: string;
  targetPct: number;
  cart: string[];
  steps: WaterfallStep[]; // gross first (positive), then signed changes
  explanation: { en: string; id: string };
  curl: string;
};

export type SafePriceRow = {
  sku: string;
  name: string;
  cls: string;
  prices: Partial<Record<ChannelId, { current_rp: number; safe_rp: number; scanned?: boolean }>>;
};

export type Change = {
  id: string;
  name: string;
  kind: "Fee update" | "New promo";
  date: string;
  from: string;
  to: string;
  counts: Partial<Record<ChannelId, number>>;
  /** Net margin % per affected product, old rules vs new rules (drives the before/after chart). */
  impact: { product: string; before: number; after: number }[];
  newLeaks: { title: string; channel: ChannelId; cart: string[]; beforePct: number; afterPct: number; reason: string }[];
};

export type Fix = {
  id: string;
  sentence: string;
  closes: number[];
  cost: "Low cost" | "Medium cost";
  breaks?: string; // golden cart id it would break, if any
};

export type GoldenCart = { id: string; cart: string; expect: string };
