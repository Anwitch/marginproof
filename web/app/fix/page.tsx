"use client";

import { useState } from "react";
import { PolarAngleAxis, RadialBar, RadialBarChart } from "recharts";
import { chartColor, ChartCard, ChartContainer, motion } from "@/components/chart";
import { Check, FileDown, LoaderCircle, ShieldCheck, TriangleAlert, WandSparkles } from "lucide-react";
import { useCheck } from "@/components/check-state";
import { Badge, Button, ButtonLink, Card, Checkbox, cx, PageHeader } from "@/components/ui";
import { fixes, goldenCarts, recommendedFixes } from "@/lib/mock/fixes";
import { findings } from "@/lib/mock/findings";
import { campaign, channelName, evidence, seller } from "@/lib/mock/workspace";
import { formatRp, marginOf } from "@/lib/format";

/** Every leak with its rupiah below the rule, in leak order. */
const leaks = findings.map((f) => ({ id: f.id, label: `Leak ${f.id} · ${channelName(f.channel)}`, below_rp: marginOf(f.steps, f.targetPct).below_rp }));

function downloadEvidence(selected: string[]) {
  const lines = [
    `# Evidence report · ${seller.name}`,
    "",
    "**Claim:** No leak within the modelled rules",
    `**Agreement:** ${evidence.agree} of ${evidence.total} edge-case carts agree with checkout`,
    "",
    "## Leaks closed",
    ...findings.map((f) => `- Leak ${f.id} (${f.channel}): ${formatRp(marginOf(f.steps, f.targetPct).net_rp)} per order before the fix`),
    "",
    "## Fixes applied",
    ...fixes.filter((f) => selected.includes(f.id)).map((f) => `- ${f.sentence}`),
    "",
    "## Golden carts kept",
    ...goldenCarts.map((g) => `- ${g.id}: ${g.cart}: ${g.expect}`),
    "",
    "## Assumptions",
    "- Fee schedules are demo values (see the rules map for versions).",
    "- Rules marked Needs review or Not modelled are excluded from the claim.",
  ];
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/markdown" }));
  Object.assign(document.createElement("a"), { href: url, download: "marginproof-evidence.md" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1_000); // revoking right after click() can cancel the download
}

export default function FixPage() {
  const { status, applyFixes } = useCheck();
  const [selected, setSelected] = useState<string[]>(recommendedFixes);
  const running = status === "running";
  const broken = new Set(fixes.filter((f) => selected.includes(f.id) && f.breaks).map((f) => f.breaks));
  const closed = new Set(fixes.filter((f) => selected.includes(f.id)).flatMap((f) => f.closes));
  const canApply = closed.size === leaks.length && broken.size === 0;

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <>
      <PageHeader
        title="The smallest change that closes every leak."
        description="Fixes are ranked by business cost. Golden carts are the promos you want to keep: every fix must leave them working."
        action={
          <Button icon={running ? LoaderCircle : WandSparkles} onClick={applyFixes} disabled={running || !canApply || status === "clean"} className={cx(running && "[&>svg]:animate-spin")}>
            {running ? "Re-checking…" : "Apply and re-check"}
          </Button>
        }
      />

      {status === "clean" && (
        <div className="mb-6 animate-rise rounded-card border border-safe/25 bg-safe-bg/60 p-8">
          <ShieldCheck className="text-safe" size={26} strokeWidth={1.5} />
          <p className="mt-4 text-[28px] display">No leak within the modelled rules.</p>
          <p className="num mt-2 text-[14px] text-muted">
            {evidence.agree} of {evidence.total} edge-case carts agree with checkout · {closed.size} leaks closed · {goldenCarts.length} golden carts kept
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button icon={FileDown} onClick={() => downloadEvidence(selected)}>
              Download evidence report
            </Button>
            <ButtonLink href="/findings" variant="secondary">
              Back to findings
            </ButtonLink>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <Card
          title="Suggested fixes"
          actions={
            broken.size > 0 ? (
              <Badge tone="review">Breaks a golden cart</Badge>
            ) : (
              <span className="num text-[13px] text-muted">{closed.size} of {leaks.length} leaks closed</span>
            )
          }
        >
          <ul className="px-3 pb-3">
            {fixes.map((f) => {
              const on = selected.includes(f.id);
              return (
                <li key={f.id}>
                  <label
                    htmlFor={`fix-${f.id}`}
                    className={cx("flex w-full cursor-pointer items-start gap-3.5 rounded-panel p-3 text-left transition-colors duration-160 ease-out hover:bg-wash", status === "clean" && "pointer-events-none")}
                  >
                    <Checkbox id={`fix-${f.id}`} checked={on} onCheckedChange={() => toggle(f.id)} disabled={status === "clean"} className="mt-0.5" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] text-ink">{f.sentence}</span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-2 text-[12.5px] text-muted">
                        Closes leak {f.closes.join(", ")}
                        <Badge tone={f.cost === "Low cost" ? "safe" : "review"} icon={false}>
                          {f.cost}
                        </Badge>
                        {f.breaks && <Badge tone="loss">Breaks {f.breaks}</Badge>}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </Card>

        <div className="flex flex-col gap-4 self-start">
        <ChartCard
          title="Leaks closed"
          description="Updates as you pick fixes"
          takeaway={closed.size === leaks.length ? `Campaign worst case ${formatRp(campaign.worst_rp)} → Rp0` : `${leaks.length - closed.size} leaks still open`}
          takeawayTone={closed.size === leaks.length ? "safe" : "loss"}
          delay={60}
        >
          <div className="flex items-center gap-5">
            <div className="relative size-[132px] shrink-0">
              <ChartContainer config={{}} className="h-[132px]">
                <RadialBarChart data={[{ value: closed.size, fill: closed.size === leaks.length ? chartColor.safe : chartColor.primary }]} innerRadius={50} outerRadius={64} startAngle={90} endAngle={-270}>
                  <PolarAngleAxis type="number" domain={[0, leaks.length]} tick={false} axisLine={false} />
                  <RadialBar dataKey="value" background={{ fill: "var(--color-wash)" }} cornerRadius={10} {...motion} />
                </RadialBarChart>
              </ChartContainer>
              <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                <p className="text-[24px] leading-none figure">
                  {closed.size}
                  <span className="text-[16px] text-muted">/{leaks.length}</span>
                </p>
              </div>
            </div>
            <ul className="min-w-0 flex-1 space-y-1.5">
              {leaks.map((l) => {
                const done = closed.has(l.id);
                return (
                  <li key={l.id} className="flex items-center gap-2 text-[12.5px]">
                    <span className={cx("size-1.5 shrink-0 rounded-full", done ? "bg-safe" : "bg-loss")} />
                    <span className="min-w-0 flex-1 truncate text-body">{l.label}</span>
                    <span className={cx("num shrink-0 font-medium", done ? "text-safe" : "text-loss")}>{done ? "Closed" : formatRp(-l.below_rp)}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </ChartCard>

        <Card title="Golden carts" delay={80}>
          <ul>
            {goldenCarts.map((g) => {
              const bad = broken.has(g.id);
              return (
                <li key={g.id} className="flex gap-3 border-t border-hairline px-5 py-4">
                  <span className={cx("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full", bad ? "bg-review-bg text-review" : "bg-safe-bg text-safe")}>
                    {bad ? <TriangleAlert size={11} strokeWidth={2.25} /> : <Check size={11} strokeWidth={2.5} />}
                  </span>
                  <span>
                    <span className="block text-[14px] font-medium">
                      <span className="mr-1.5 font-mono text-[11px] text-muted">{g.id}</span>
                      {g.cart}
                    </span>
                    <span className={cx("text-[13px]", bad ? "text-review" : "text-muted")}>{bad ? "A selected fix breaks this cart" : g.expect}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
        </div>
      </div>
    </>
  );
}
