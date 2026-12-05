import { test } from "node:test";
import assert from "node:assert/strict";
import { checkCart, checkPromo, suggestFixes, understandPromo, cartTypes, promoToText } from "./promo.ts";

const v15 = "Voucher toko 15% maks Rp30rb, min belanja Rp50rb di Shopee";

test("understands a promo written the way sellers write it", () => {
  const { promo, understood } = understandPromo(v15);
  assert.deepEqual(promo, { channel: "shopee", pct: 15, cap_rp: 30_000, minSpend_rp: 50_000, exclude: [] });
  for (const u of understood) assert.ok(v15.slice(...u.span).length > 0, u.label);
  assert.equal(understandPromo("Diskon 10% max 20k minimum 100.000 di TikTok").promo.minSpend_rp, 100_000);
});

test("the cheap Shopee cart reproduces leak 1 exactly", () => {
  const { promo } = understandPromo(v15);
  const r = checkCart(promo, cartTypes[0]);
  assert.equal(r.net_rp, -3_681);
  assert.equal(r.ok, false);
});

test("V15 as written breaks the rule; Rp85.000 minimum spend fixes it", () => {
  const { promo } = understandPromo(v15);
  assert.equal(checkPromo(promo).safe, false);
  const fixes = suggestFixes(promo);
  const spend = fixes.find((f) => f.kind === "minSpend");
  assert.equal(spend?.value, 85_000);
  assert.equal(checkPromo(spend!.promo!).safe, true);
  const pct = fixes.find((f) => f.kind === "pct");
  assert.equal(pct?.value, null, "the cheapest carts lose even at 5%, so lowering the discount alone cannot help");
});

test("no voucher (0%) or an absurd discount never breaks the checker", () => {
  const zero = { channel: "shopee" as const, pct: 0, cap_rp: null, minSpend_rp: 50_000, exclude: [] };
  const worst = checkPromo(zero).worst;
  assert.ok(worst && !worst.steps.some((s) => s.label === "Your voucher"), "no voucher step when the discount is zero");
  assert.doesNotThrow(() => suggestFixes({ ...zero, pct: 1e9 }));
});

test("a fixed promo can be written back and read again", () => {
  const fixed = { channel: "shopee" as const, pct: 15, cap_rp: 30_000, minSpend_rp: 85_000, exclude: [] };
  const text = promoToText(fixed);
  assert.equal(text, "Voucher toko 15% maks Rp30rb min belanja Rp85rb di Shopee");
  assert.deepEqual(understandPromo(text).promo, fixed);
});
