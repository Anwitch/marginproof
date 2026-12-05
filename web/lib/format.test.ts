// Run with `npm test` (Node's built-in runner, no extra dependencies).
import { test } from "node:test";
import assert from "node:assert/strict";
import { formatRp, formatRpCompact, formatPct, marginOf } from "./format.ts";
import { findings } from "./mock/findings.ts";
import { fillExplanation } from "./explain.ts";

test("formatRp uses Indonesian grouping and a true minus", () => {
  assert.equal(formatRp(53000), "Rp53.000");
  assert.equal(formatRp(-3681), "−Rp3.681");
  assert.equal(formatRp(0), "Rp0");
});

test("formatPct switches decimal mark for Indonesian", () => {
  assert.equal(formatPct(-8.17), "−8.2%");
  assert.equal(formatPct(-8.17, "id"), "−8,2%");
  assert.equal(formatPct(13.2, "en", true), "+13.2%");
});

test("leak 1 waterfall matches the documented numbers", () => {
  const m = marginOf(findings[0].steps, 10);
  assert.deepEqual([m.net_rp, m.revenue_rp, m.target_rp, m.below_rp], [-3681, 45050, 4505, 8186]);
});

test("every mock finding breaks its margin rule", () => {
  for (const f of findings) assert.ok(marginOf(f.steps, f.targetPct).below_rp > 0, `leak ${f.id}`);
});

test("formatRpCompact is for axis ticks only", () => {
  assert.equal(formatRpCompact(53000), "Rp53k");
  assert.equal(formatRpCompact(5_040_000), "Rp5.0M");
  assert.equal(formatRpCompact(-4000), "\u2212Rp4k");
});

test("every explanation token resolves to a solver number", () => {
  for (const f of findings) {
    for (const lang of ["en", "id"] as const) {
      const parts = fillExplanation(f.explanation[lang], f.steps, f.targetPct, lang);
      assert.ok(parts.some((p) => "token" in p), `leak ${f.id} ${lang} has no numbers`);
    }
  }
  const leak1 = fillExplanation(findings[0].explanation.en, findings[0].steps, 10);
  assert.deepEqual(leak1.filter((p) => "token" in p).map((p) => ("value" in p ? p.value : "")), ["\u2212Rp7.950", "\u2212Rp2.477", "\u2212Rp1.250", "\u2212Rp3.681"]);
});
