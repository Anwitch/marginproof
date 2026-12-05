"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, Tooltip as ChartTooltip, XAxis, YAxis } from "recharts";
import { ArrowRight, Check, LoaderCircle, RotateCw, TrendingUp } from "lucide-react";
import { AiIcon } from "@/components/icons";
import { setPendingPrompt } from "@/lib/prompt-store";
import { useCheck } from "@/components/check-state";
import { AreaGradient, axis, pctTick, chartColor, ChartCard, ChartContainer, ChartLegend, ChartTooltipContent, grid, motion, type ChartConfig } from "@/components/chart";
import { Button, cx, PageHeader, Segmented } from "@/components/ui";
import { channels, channelName, feeEvents, feeTimeline } from "@/lib/mock/workspace";
import { findings } from "@/lib/mock/findings";
import { leak5 } from "@/lib/mock/fixes";
import type { ChannelId } from "@/lib/types";

const feeConfig = {
  shopee: { label: "Shopee", color: chartColor.primary },
  tiktok: { label: "TikTok Shop", color: chartColor.secondary },
} satisfies ChartConfig;

const leakConfig = { leaks: { label: "Leaks", color: chartColor.loss } } satisfies ChartConfig;

type Series = "both" | "shopee" | "tiktok";

function FeeChart() {
  const [series, setSeries] = useState<Series>("both");
  const keys = series === "both" ? (["shopee", "tiktok"] as const) : ([series] as const);
  const first = feeTimeline[0];
  const last = feeTimeline[feeTimeline.length - 1];

  return (
    <ChartCard
      className="lg:col-span-2"
      title="Seller fees in 2026"
      description="Mandatory fees on a typical Rp100.000 order, as a share of the order"
      action={
        <Segmented
          label="Channel"
          value={series}
          onChange={setSeries}
          options={[
            { value: "both", label: "Both" },
            { value: "shopee", label: "Shopee" },
            { value: "tiktok", label: "TikTok Shop" },
          ]}
        />
      }
      takeaway={`Shopee up ${(last.shopee - first.shopee).toFixed(1)} pts and TikTok Shop up ${(last.tiktok - first.tiktok).toFixed(1)} pts since December`}
      takeawayTone="loss"
      icon={TrendingUp}
      sub="Every step can turn a profitable voucher into a losing one · Demo values"
    >
      <div className="mb-2 flex justify-end">
        <ChartLegend config={feeConfig} keys={[...keys]} />
      </div>
      <ChartContainer config={feeConfig} className="h-[230px]">
        <AreaChart data={feeTimeline} margin={{ left: 0, right: 8, top: 18 }}>
          <defs>
            <AreaGradient id="fill-shopee" color={chartColor.primary} />
            <AreaGradient id="fill-tiktok" color={chartColor.secondary} />
          </defs>
          <CartesianGrid {...grid} />
          <XAxis dataKey="month" {...axis} />
          <YAxis {...axis} width={40} domain={[0, 16]} ticks={[0, 4, 8, 12, 16]} tickFormatter={pctTick} />
          {feeEvents.map((e) => (
            <ReferenceLine key={e.month} x={e.month} stroke="var(--color-hairline-strong)" strokeDasharray="3 3" label={{ value: e.label, position: "insideTopLeft", fontSize: 11, offset: 6, dy: -16 }} />
          ))}
          <ChartTooltip cursor={{ stroke: "var(--color-hairline-strong)" }} content={<ChartTooltipContent format={(v) => `${v.toFixed(1)}%`} />} />
          {keys.map((k) => (
            <Area key={k} dataKey={k} type="stepAfter" stroke={`var(--color-${k})`} strokeWidth={2} fill={`url(#fill-${k})`} {...motion} />
          ))}
        </AreaChart>
      </ChartContainer>
    </ChartCard>
  );
}

function LeaksByChannel() {
  const { status } = useCheck();
  const count = (id: ChannelId) => (status === "clean" ? 0 : findings.filter((f) => f.channel === id).length + (leak5.channel === id ? 1 : 0));
  const data = channels.map((c) => ({ channel: channelName(c.id), leaks: count(c.id) }));
  const total = data.reduce((s, d) => s + d.leaks, 0);

  return (
    <ChartCard
      title="Where the leaks are"
      description="Confirmed leaks per channel, last check"
      takeaway={total ? `${total} leaks across ${data.filter((d) => d.leaks).length} channels` : "No leaks within the modelled rules"}
      takeawayTone={total ? "loss" : "safe"}
      sub={total ? "TikTok Shop's leak comes from the 18 May fee change" : "412 of 412 edge-case carts agree"}
      delay={60}
    >
      <ChartContainer config={leakConfig} className="h-[230px]">
        <BarChart data={data} layout="vertical" margin={{ left: 0, right: 28, top: 4 }}>
          <XAxis type="number" hide domain={[0, 3]} />
          <YAxis type="category" dataKey="channel" {...axis} width={78} />
          <ChartTooltip cursor={{ fill: "var(--color-wash)" }} content={<ChartTooltipContent />} />
          <Bar dataKey="leaks" radius={6} barSize={22} background={{ fill: "var(--color-wash)", radius: 6 }} {...motion}>
            {data.map((d) => (
              <Cell key={d.channel} fill={d.leaks ? chartColor.loss : chartColor.neutral} />
            ))}
            <LabelList dataKey="leaks" position="right" offset={8} className="fill-ink" fontSize={12} fontWeight={600} />
          </Bar>
        </BarChart>
      </ChartContainer>
    </ChartCard>
  );
}

const promptExamples = ["Voucher toko 15% maks Rp30rb, min belanja Rp50rb di Shopee", "Gratis ongkir + diskon 10% min Rp150rb di TikTok Shop"];

/** Where the seller's data comes from, in their words (no file formats). */
const connections = [
  { name: "Shopify", sub: "Your own store · 12 discounts", mark: "S", color: "#5e8e3e" },
  { name: "Shopee", sub: "Star seller · 4 vouchers", mark: "S", color: "#ee4d2d" },
  { name: "TikTok Shop", sub: "2 vouchers", mark: "T", color: "#14161c" },
  { name: "Product costs", sub: "From your spreadsheet · 60 products", mark: "⊞", color: "#1f9d63" },
];

function AttentionCard({ href, value, tone, title, sub, cta, delay }: { href: string; value: string; tone: "loss" | "safe" | "ink"; title: string; sub: string; cta: string; delay: number }) {
  return (
    <Link
      href={href}
      className="group flex animate-rise flex-col rounded-card border border-hairline bg-white p-5 transition-[border-color,transform] duration-160 ease-out hover:border-hairline-strong active:scale-[.99]"
      style={{ animationDelay: `${delay}ms` }}
    >
      <span key={value} className={cx("animate-settle text-[30px] leading-none figure", tone === "loss" ? "text-loss" : tone === "safe" ? "text-safe" : "text-ink")}>
        {value}
      </span>
      <span className="mt-3 text-[14.5px] font-semibold tracking-[-0.02em]">{title}</span>
      <span className="mt-1 flex-1 text-[13px] text-muted">{sub}</span>
      <span className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-blue">
        {cta}
        <ArrowRight size={14} className="transition-transform duration-160 ease-out group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

export default function HomePage() {
  const { status, runCheck } = useCheck();
  const router = useRouter();
  const running = status === "running";
  const clean = status === "clean";
  const [idea, setIdea] = useState("");

  async function run() {
    await runCheck();
    router.push("/findings");
  }

  function check(text: string) {
    setPendingPrompt(text);
    router.push("/check");
  }

  return (
    <>
      <PageHeader
        title="Good evening, Kopi Senja."
        description="Last checked 2 minutes ago across your own store, Shopee, TikTok Shop and the café contract."
        action={
          <Button variant="secondary" icon={running ? LoaderCircle : RotateCw} onClick={run} disabled={running} className={cx(running && "[&>svg]:animate-spin")}>
            {running ? "Checking…" : "Check again"}
          </Button>
        }
      />

      {/* Ask before you publish: the AI's main job, front and centre */}
      <section className="mb-6 animate-rise overflow-hidden rounded-card border border-blue/25 bg-[linear-gradient(180deg,var(--color-blue-soft),#fff_70%)]">
        <div className="px-5 pt-5">
          <p className="flex items-center gap-1.5 text-[12.5px] font-medium text-blue">
            <AiIcon size={15} />
            Ask before you publish
          </p>
          <h2 className="mt-1.5 text-[19px] display">Planning a promo? Describe it, and we&apos;ll check every order it could create.</h2>
        </div>
        <form
          className="m-3 mt-4 rounded-[12px] border border-hairline bg-white p-3 transition-[border-color,box-shadow] duration-160 ease-out focus-within:border-blue/50 focus-within:shadow-[0_0_0_3px_var(--color-blue-soft)]"
          onSubmit={(e) => {
            e.preventDefault();
            if (idea.trim()) check(idea);
          }}
        >
          <input
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            aria-label="Describe your promo"
            placeholder="e.g. Voucher 15% maks Rp30rb, min belanja Rp50rb di Shopee"
            className="w-full bg-transparent px-1 text-[15px] outline-none placeholder:text-faint"
          />
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {promptExamples.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => check(ex)}
                  className="rounded-full border border-hairline bg-wash px-3 py-1 text-[12.5px] text-body transition-[background-color,border-color,transform] duration-160 ease-out hover:border-hairline-strong hover:bg-white active:scale-[.97]"
                >
                  {ex}
                </button>
              ))}
            </div>
            <Button type="submit" icon={AiIcon} className="h-9 px-3.5 text-[13.5px]" disabled={!idea.trim()}>
              Check with AI
            </Button>
          </div>
        </form>
      </section>

      <h2 className="mb-3 text-[15px] font-semibold tracking-[-0.02em]">Needs your attention</h2>
      <div className="mb-6 grid gap-3 md:grid-cols-3">
        <AttentionCard
          href="/findings"
          value={clean ? "0" : "4"}
          tone={clean ? "safe" : "loss"}
          title={clean ? "No orders lose money" : "Orders that lose money"}
          sub={clean ? "Every leak is closed within the modelled rules." : "Each one confirmed on a real checkout, with the exact cart."}
          cta={clean ? "See the evidence" : "See them"}
          delay={60}
        />
        <AttentionCard href="/safe-prices" value="3" tone="ink" title="Prices below safe on Shopee" sub="Drip bag 5-pack is Rp4.000 too low under your current vouchers." cta="Fix prices" delay={100} />
        <AttentionCard href="/changes" value="18 May" tone="ink" title="TikTok Shop raised its logistics cap" sub="Grinders now lose money with your TikTok voucher." cta="See what changed" delay={140} />
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <FeeChart />
        <LeaksByChannel />
      </div>

      <section className="animate-rise rounded-card border border-hairline bg-white" style={{ animationDelay: "200ms" }}>
        <header className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
          <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Connected</h2>
          <Link href="/setup" className="text-[13px] font-medium text-blue">
            Manage connections
          </Link>
        </header>
        <ul className="grid gap-px border-t border-hairline bg-hairline sm:grid-cols-2 lg:grid-cols-4">
          {connections.map((c) => (
            <li key={c.name} className="flex items-center gap-3 bg-white px-5 py-3.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-[9px] text-[13px] font-semibold text-white" style={{ background: c.color }}>
                {c.mark}
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 text-[13.5px] font-medium">
                  {c.name}
                  <Check size={13} strokeWidth={2.5} className="text-safe" />
                </span>
                <span className="block truncate text-[12px] text-muted">{c.sub}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
