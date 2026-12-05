"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Pie, PieChart, ReferenceLine, Tooltip as ChartTooltip, XAxis, YAxis } from "recharts";
import { BarChart3, Copy, ShieldCheck, TrendingDown, WandSparkles } from "lucide-react";
import { useCheck } from "@/components/check-state";
import { Badge, Button, ButtonLink, CodeBlock, copy, Drawer, PageHeader, Pill, Segmented, Stat, StatRow } from "@/components/ui";
import { Waterfall } from "@/components/waterfall";
import { AiByline, Explanation } from "@/components/explanation";
import { axis, pctTick, WrapTick, chartColor, ChartCard, ChartContainer, ChartLegend, ChartTooltipContent, grid, motion, type ChartConfig } from "@/components/chart";
import { findings } from "@/lib/mock/findings";
import { channelName, evidence, marginRules } from "@/lib/mock/workspace";
import { formatPct, formatRp, marginOf } from "@/lib/format";
import type { Finding } from "@/lib/types";

const marginConfig = { margin: { label: "Net margin", color: chartColor.loss } } satisfies ChartConfig;

const causeConfig = {
  discount: { label: "Discounts and vouchers", color: chartColor.primary },
  fee: { label: "Marketplace and payment fees", color: chartColor.secondary },
  shipping: { label: "Shipping paid by you", color: chartColor.review },
  rebate: { label: "B2B rebate", color: chartColor.neutral },
} satisfies ChartConfig;

/** Everything taken out of the leaking orders between gross and HPP, grouped by cause. */
const causes = (Object.keys(causeConfig) as (keyof typeof causeConfig)[]).map((kind) => ({
  kind,
  value: -findings.flatMap((f) => f.steps).filter((s) => s.kind === kind).reduce((sum, s) => sum + s.amount_rp, 0),
  fill: causeConfig[kind].color,
})).sort((a, b) => b.value - a.value);
const causeTotal = causes.reduce((s, c) => s + c.value, 0);

/** Where an order sits against its rule, on a −25%…+25% track. Rule label above, zero below: they never share a row. */
function MarginBar({ pct, target }: { pct: number; target: number }) {
  const clamp = (v: number) => Math.max(-25, Math.min(25, v));
  const x = (v: number) => `${((clamp(v) + 25) / 50) * 100}%`;
  return (
    <div className="w-[240px]" role="img" aria-label={`Net margin ${formatPct(pct)} against a ${target}% rule`}>
      <div className="relative mb-1.5 h-4 text-[11px]">
        <span className="absolute -translate-x-1/2 font-medium whitespace-nowrap text-blue" style={{ left: x(target) }}>
          {target}% rule
        </span>
      </div>
      <div className="relative h-2 rounded-full bg-wash">
        <span className="absolute inset-y-0 left-1/2 w-px bg-hairline-strong" />
        <span
          className="absolute inset-y-0 origin-left animate-[fill_520ms_var(--ease-out)_both] rounded-full bg-loss"
          style={pct < 0 ? { left: x(pct), right: "50%", transformOrigin: "right" } : { left: "50%", right: `calc(100% - ${x(pct)})` }}
        />
        <span className="absolute -inset-y-1 w-[2px] -translate-x-1/2 rounded-full bg-blue" style={{ left: x(target) }} />
      </div>
      <div className="relative mt-1.5 h-4 text-[11px] text-muted">
        <span className="absolute left-1/2 -translate-x-1/2">0%</span>
      </div>
    </div>
  );
}

const ranked = findings
  .map((f) => ({ ...f, m: marginOf(f.steps, f.targetPct) }))
  .sort((a, b) => b.m.below_rp - a.m.below_rp);

export default function FindingsPage() {
  const { status } = useCheck();
  const [lang, setLang] = useState<"en" | "id">("en");
  const [hovered, setHovered] = useState<string | null>(null);
  const [open, setOpen] = useState<(Finding & { m: ReturnType<typeof marginOf> }) | null>(null);

  const header = (
    <PageHeader
      title="Orders that lose money."
      description="Every cart below was found by the solver and replayed on an independent checkout. Ranked by rupiah below your margin rule."
      action={
        status === "leaks" && (
          <ButtonLink href="/fix" icon={WandSparkles}>
            Fix these leaks
          </ButtonLink>
        )
      }
    />
  );

  if (status === "clean") {
    return (
      <>
        {header}
        <div className="animate-rise rounded-card border border-safe/25 bg-safe-bg/60 p-10 text-center">
          <ShieldCheck className="mx-auto text-safe" size={28} strokeWidth={1.5} />
          <p className="mt-4 text-[28px] display">No leak within the modelled rules.</p>
          <p className="mt-2 text-[14px] text-muted">
            {evidence.agree} of {evidence.total} edge-case carts agree with checkout.
          </p>
        </div>
      </>
    );
  }

  if (status === "idle" || status === "running") {
    return (
      <>
        {header}
        <div className="animate-rise rounded-card border border-hairline p-12 text-center">
          <p className="text-[22px] display">{status === "running" ? "Checking every cart…" : "No check has run yet."}</p>
          <p className="mt-2 text-[14px] text-muted">Run a margin check from the workspace.</p>
          <ButtonLink href="/" variant="secondary" className="mt-6">
            Go to workspace
          </ButtonLink>
        </div>
      </>
    );
  }

  const worst = Math.min(...ranked.map((f) => f.m.net_rp));
  const below = ranked.reduce((s, f) => s + f.m.below_rp, 0);

  return (
    <>
      {header}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {marginRules.map((r) => (
            <Pill key={r}>{r}</Pill>
          ))}
        </div>
        <Segmented
          label="Explanation language"
          value={lang}
          onChange={setLang}
          options={[
            { value: "en", label: "EN" },
            { value: "id", label: "ID" },
          ]}
        />
      </div>

      <StatRow>
        <Stat label="Confirmed leaks" value={String(ranked.length)} sub="All replayed on checkout" />
        <Stat label="Worst order" value={formatRp(worst)} tone="loss" sub="Net margin, one order" />
        <Stat label="Below rule, all leaks" value={formatRp(below)} sub="Per order, summed" />
        <Stat label="Search time" value={`${evidence.searchSeconds} s`} sub="4 channels, every cart" />
      </StatRow>

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <ChartCard
          className="lg:col-span-2"
          title="Net margin per leaking order"
          description="Every bar under the dashed line breaks your margin rule"
          takeaway={`${ranked.filter((f) => f.m.net_rp < 0).length} of ${ranked.length} orders lose money outright`}
          takeawayTone="loss"
          icon={TrendingDown}
          sub="B2B is held to its own 6% rule · click a bar to open its waterfall"
          delay={60}
        >
          <ChartContainer config={marginConfig} className="h-[240px]">
            <BarChart data={ranked.map((f) => ({ name: `Leak ${f.id} · ${channelName(f.channel)}`, margin: Number(f.m.marginPct.toFixed(1)), f }))} margin={{ top: 22, left: 0, right: 60 }}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="name" {...axis} interval={0} height={46} tick={<WrapTick />} />
              <YAxis {...axis} width={44} domain={[-20, 15]} ticks={[-20, -10, 0, 10]} tickFormatter={pctTick} />
              <ReferenceLine y={0} stroke="var(--color-hairline-strong)" />
              <ReferenceLine y={10} stroke={chartColor.primary} strokeDasharray="4 4" label={{ value: "10% rule", position: "right", fontSize: 11, fill: chartColor.primary }} />
              <ChartTooltip cursor={{ fill: "var(--color-wash)" }} content={<ChartTooltipContent format={(v) => formatPct(v)} />} />
              <Bar dataKey="margin" radius={6} barSize={44} className="cursor-pointer" onClick={(d) => setOpen((d.payload as { f: typeof ranked[number] }).f)} {...motion}>
                {ranked.map((f) => (
                  <Cell key={f.id} fill={f.m.net_rp < 0 ? chartColor.loss : chartColor.lossSoft} />
                ))}
                <LabelList dataKey="margin" position="top" offset={8} formatter={(v) => formatPct(Number(v))} className="fill-ink" fontSize={12} fontWeight={600} />
              </Bar>
            </BarChart>
          </ChartContainer>
        </ChartCard>

        <ChartCard title="What eats the margin" description="Taken out of all leaking orders, before product cost" takeaway={`${Math.round((causes[0].value / causeTotal) * 100)}% comes from ${causeConfig[causes[0].kind].label.toLowerCase()}`} sub={`Then ${causes.slice(1).filter((c) => c.value > 0).map((c) => `${causeConfig[c.kind].label.toLowerCase()} ${Math.round((c.value / causeTotal) * 100)}%`).join(", ")}`} delay={100}>
          <div className="relative">
            <ChartContainer config={causeConfig} className="h-[180px]">
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent format={formatRp} />} />
                <Pie data={causes} dataKey="value" nameKey="kind" innerRadius={58} outerRadius={84} paddingAngle={2} cornerRadius={4} stroke="none" {...motion} />
              </PieChart>
            </ChartContainer>
            <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
              <div>
                <p className="text-[18px] leading-none figure">{formatRp(causeTotal)}</p>
                <p className="mt-1 text-[11.5px] text-muted">taken out</p>
              </div>
            </div>
          </div>
          <div className="mt-3">
            <ChartLegend config={causeConfig} />
          </div>
        </ChartCard>
      </div>

      <div className="flex flex-col gap-3">
        {ranked.map((f, i) => (
          <article
            key={f.id}
            className="animate-rise rounded-card border border-hairline bg-white p-6 transition-colors duration-150 hover:border-hairline-strong"
            style={{ animationDelay: `${120 + i * 60}ms` }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="inactive" icon={false}>
                {channelName(f.channel)}
              </Badge>
              <span className="text-[13px] text-muted">
                Leak {f.id} · {f.rule}
              </span>
              <span className="ml-auto">
                <Badge tone="safe">Confirmed by checkout</Badge>
              </span>
            </div>

            <div className="mt-4 grid gap-x-8 gap-y-5 md:grid-cols-[minmax(0,1fr)_240px]">
              <div className="min-w-0">
                <p className="flex items-baseline gap-3">
                  <span className={`text-[28px] leading-none figure ${f.m.net_rp < 0 ? "text-loss" : "text-ink"}`}>{formatRp(f.m.net_rp)}</span>
                  <span className="num text-[14px] text-muted">{formatPct(f.m.marginPct)} net margin</span>
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  <span className="micro mr-1">Minimal cart</span>
                  {f.cart.map((c) => (
                    <Pill key={c}>{c}</Pill>
                  ))}
                </div>

                <div className="mt-4">
                  <AiByline className="mb-1.5" />
                  <Explanation template={f.explanation[lang]} steps={f.steps} targetPct={f.targetPct} lang={lang} />
                </div>

                <div className="mt-3 -ml-3 flex gap-1">
                  <Button variant="ghost" icon={BarChart3} onClick={() => setOpen(f)}>
                    View waterfall
                  </Button>
                  <Button variant="ghost" icon={Copy} onClick={() => copy(f.curl)}>
                    Copy cURL
                  </Button>
                </div>
              </div>

              <div className="md:border-l md:border-hairline md:pl-6">
                <p className="micro">Against the rule</p>
                <p className="num mt-1 mb-3 text-[14px] font-medium">
                  {formatRp(f.m.below_rp)} below {f.targetPct}%
                </p>
                <MarginBar pct={f.m.marginPct} target={f.targetPct} />
              </div>
            </div>
          </article>
        ))}
      </div>

      <Drawer open={!!open} onClose={() => setOpen(null)} eyebrow={open ? `Leak ${open.id} · ${channelName(open.channel)}` : ""} title={open ? `${formatRp(open.m.net_rp)} on this order` : ""}>
        {open && (
          <div className="space-y-7">
            <Badge tone="safe">Confirmed by checkout · matches within Rp1</Badge>
            <Waterfall steps={open.steps} targetPct={open.targetPct} highlight={hovered} />
            <div className="rounded-panel border border-hairline bg-wash/50 p-4">
              <AiByline className="mb-2" />
              <Explanation template={open.explanation[lang]} steps={open.steps} targetPct={open.targetPct} lang={lang} onHover={setHovered} />
              <p className="mt-2 text-[12px] text-muted">Hover a number to see its step in the waterfall.</p>
            </div>
            <div>
              <p className="micro mb-2.5">Replay on checkout</p>
              <CodeBlock code={open.curl} label="cURL" />
            </div>
          </div>
        )}
      </Drawer>
    </>
  );
}
