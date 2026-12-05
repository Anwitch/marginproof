"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, PolarAngleAxis, RadialBar, RadialBarChart, Tooltip as ChartTooltip, XAxis, YAxis } from "recharts";
import { axis, chartColor, ChartCard, ChartContainer, ChartLegend, ChartTooltipContent, grid, motion, type ChartConfig } from "@/components/chart";
import { ArrowRight } from "lucide-react";
import { Badge, ButtonLink, Card, Chip, CodeBlock, cx, Drawer, PageHeader, td, th, Tooltip } from "@/components/ui";
import { rules } from "@/lib/mock/rules";
import { channels, channelName } from "@/lib/mock/workspace";
import type { ChannelId, Rule, RuleStatus, Tone } from "@/lib/types";

const status: Record<RuleStatus, { tone: Tone; label: string }> = {
  modelled: { tone: "safe", label: "Modelled" },
  needs_review: { tone: "review", label: "Needs review" },
  not_modelled: { tone: "inactive", label: "Not modelled" },
};

const statusConfig = {
  modelled: { label: "Modelled", color: chartColor.safe },
  needs_review: { label: "Needs review", color: chartColor.review },
  not_modelled: { label: "Not modelled", color: chartColor.neutral },
} satisfies ChartConfig;

const perChannel = [...channels.map((c) => ({ id: c.id as ChannelId | "all", name: channelName(c.id) })), { id: "all" as const, name: "All channels" }].map(({ id, name }) => {
  const own = rules.filter((r) => r.channel === id);
  return {
    name,
    modelled: own.filter((r) => r.status === "modelled").length,
    needs_review: own.filter((r) => r.status === "needs_review").length,
    not_modelled: own.filter((r) => r.status === "not_modelled").length,
  };
});

function quoteOf(r: Rule) {
  return r.source.text.slice(...r.source.span);
}

export default function RulesPage() {
  const [filter, setFilter] = useState<ChannelId | "all">("all");
  const [open, setOpen] = useState<Rule | null>(null);
  const shown = rules.filter((r) => filter === "all" || r.channel === filter || r.channel === "all");
  const count = (s: RuleStatus) => rules.filter((r) => r.status === s).length;

  return (
    <>
      <PageHeader
        title="Every rule, traced to its source."
        description="Each promotion, fee and contract term becomes one formal rule. Click a source to see the exact words it came from."
        action={
          <ButtonLink href="/findings" icon={ArrowRight}>
            Continue to findings
          </ButtonLink>
        }
      />

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <ChartCard
          title="Coverage"
          description="Source rules turned into formal rules"
          takeaway={`${rules.length - count("modelled")} rules limit the claim`}
          takeawayTone={count("modelled") === rules.length ? "safe" : "ink"}
          sub="Loyalty points needs review · tumbler gift is not modelled"
        >
          <div className="relative">
            <ChartContainer config={statusConfig} className="h-[200px]">
              <RadialBarChart data={[{ name: "modelled", value: count("modelled"), fill: chartColor.safe }]} innerRadius={70} outerRadius={92} startAngle={90} endAngle={-270}>
                <PolarAngleAxis type="number" domain={[0, rules.length]} tick={false} axisLine={false} />
                <RadialBar dataKey="value" background={{ fill: "var(--color-wash)" }} cornerRadius={10} {...motion} />
              </RadialBarChart>
            </ChartContainer>
            <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
              <div>
                <p className="text-[30px] leading-none figure">
                  {count("modelled")}
                  <span className="text-[20px] text-muted">/{rules.length}</span>
                </p>
                <p className="mt-1 text-[12px] text-muted">rules modelled</p>
              </div>
            </div>
          </div>
        </ChartCard>

        <ChartCard className="lg:col-span-2" title="Rules per channel" description="Where each rule applies, and whether it is modelled" sub="Fee rules come from the platform library; promos from your brief and JSON export" delay={60}>
          <div className="mb-2 flex justify-end">
            <ChartLegend config={statusConfig} />
          </div>
          <ChartContainer config={statusConfig} className="h-[200px]">
            <BarChart data={perChannel} margin={{ left: 0, right: 8, top: 4 }}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="name" {...axis} />
              <YAxis {...axis} width={28} allowDecimals={false} />
              <ChartTooltip cursor={{ fill: "var(--color-wash)" }} content={<ChartTooltipContent />} />
              <Bar dataKey="modelled" stackId="s" fill="var(--color-modelled)" barSize={40} {...motion} />
              <Bar dataKey="needs_review" stackId="s" fill="var(--color-needs_review)" {...motion} />
              <Bar dataKey="not_modelled" stackId="s" fill="var(--color-not_modelled)" radius={[6, 6, 0, 0]} {...motion} />
            </BarChart>
          </ChartContainer>
        </ChartCard>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <Chip selected={filter === "all"} onClick={() => setFilter("all")}>
          All
        </Chip>
        {channels.map((c) => (
          <Chip key={c.id} selected={filter === c.id} onClick={() => setFilter(c.id)}>
            {channelName(c.id)}
          </Chip>
        ))}
      </div>

      <Card delay={80} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px]">
            <thead>
              <tr>
                <th className={th}>Rule</th>
                <th className={th}>Channel</th>
                <th className={th}>Formal rule</th>
                <th className={th}>Source</th>
                <th className={th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} className="transition-colors hover:bg-wash/60">
                  <td className={cx(td, "py-3")}>
                    <p className="font-medium">{r.name}</p>
                    <p className="font-mono text-[11px] text-muted">{r.id}</p>
                  </td>
                  <td className={cx(td, "text-[13px] whitespace-nowrap text-body")}>{r.channel === "all" ? "All channels" : channelName(r.channel)}</td>
                  <td className={cx(td, "max-w-[280px] font-mono text-[11.5px] text-body")}>{r.formal}</td>
                  <td className={cx(td, "max-w-[300px] py-3")}>
                    <button onClick={() => setOpen(r)} className="group block text-left">
                      <span className="block text-[12.5px] text-muted group-hover:text-blue">{r.source.file}</span>
                      <span className="line-clamp-1 text-[13.5px] text-body">“{quoteOf(r)}”</span>
                    </button>
                  </td>
                  <td className={td}>
                    <Tooltip content={r.reason ?? ""}>
                      <span tabIndex={r.reason ? 0 : undefined} className="inline-flex">
                        <Badge tone={status[r.status].tone}>{status[r.status].label}</Badge>
                      </span>
                    </Tooltip>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Drawer open={!!open} onClose={() => setOpen(null)} eyebrow={open?.source.file} title={open?.name ?? ""}>
        {open && (
          <div className="space-y-6">
            <div>
              <p className="micro mb-2.5">Source text</p>
              <p className="rounded-panel border border-hairline p-4 text-[14px] leading-relaxed whitespace-pre-wrap text-body">
                {open.source.text.slice(0, open.source.span[0])}
                <mark className="rounded-[3px] bg-blue-soft px-0.5 text-ink">{quoteOf(open)}</mark>
                {open.source.text.slice(open.source.span[1])}
              </p>
            </div>
            <div>
              <p className="micro mb-2.5">Formal rule</p>
              <CodeBlock code={open.formal} label="formal" />
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={status[open.status].tone}>{status[open.status].label}</Badge>
              {open.reason && <span className="text-[13px] text-muted">{open.reason}</span>}
            </div>
          </div>
        )}
      </Drawer>
    </>
  );
}
