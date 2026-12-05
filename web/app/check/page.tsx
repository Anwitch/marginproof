"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, Tooltip as ChartTooltip, XAxis, YAxis } from "recharts";
import { Check, Copy, ShieldCheck, TrendingDown } from "lucide-react";
import { axis, chartColor, ChartContainer, ChartTooltipContent, motion, pctTick, type ChartConfig } from "@/components/chart";
import { Explanation } from "@/components/explanation";
import { AiIcon } from "@/components/icons";
import { Badge, Button, copy, cx, DemoPill, Input, PageHeader, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui";
import { formatPct, formatRp } from "@/lib/format";
import { channelLabel, checkPromo, classLabel, promoToText, suggestFixes, understandPromo, type Promo, type PromoChannel, type Understood } from "@/lib/promo";
import { clearPendingPrompt, peekPendingPrompt } from "@/lib/prompt-store";

const examples = [
  "Voucher toko 15% maks Rp30rb, min belanja Rp50rb di Shopee",
  "Diskon 10% maks Rp25rb min belanja Rp150rb di TikTok Shop",
  "Flash sale 20% untuk semua produk di toko sendiri, min Rp100rb",
];

type Phase = "idle" | "reading" | "checking" | "done";
const READ_MS = 950;
const CHECK_MS = 900;

const marginConfig = { margin: { label: "Net margin", color: chartColor.primary } } satisfies ChartConfig;

/** The user's own sentence, with the phrases the AI understood marked by the highlighter. */
function ReadSentence({ text, understood, animate }: { text: string; understood: Understood[]; animate: boolean }) {
  const spans = [...understood].sort((a, b) => a.span[0] - b.span[0]);
  const out: React.ReactNode[] = [];
  let at = 0;
  spans.forEach((u, i) => {
    if (u.span[0] < at) return;
    out.push(<Fragment key={`t${i}`}>{text.slice(at, u.span[0])}</Fragment>);
    out.push(
      <mark key={u.field} className={cx("mark-hl", animate && "animate-highlight")} style={animate ? { animationDelay: `${i * 200}ms` } : undefined}>
        {text.slice(...u.span)}
      </mark>,
    );
    at = u.span[1];
  });
  out.push(<Fragment key="end">{text.slice(at)}</Fragment>);
  return <p className="text-[15px] leading-[1.9] text-body">{out}</p>;
}

function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-hairline py-2.5 first:border-t-0">
      <label htmlFor={htmlFor} className="text-[13.5px] text-muted">
        {label}
      </label>
      {children}
    </div>
  );
}

const numberCls = "h-8 w-[128px] rounded-[8px] px-2.5 text-right text-[13.5px] font-medium";

export default function CheckPage() {
  const [text, setText] = useState(() => peekPendingPrompt() ?? examples[0]);
  const [phase, setPhase] = useState<Phase>(() => (peekPendingPrompt() ? "reading" : "idle"));
  const [read, setRead] = useState(() => understandPromo(peekPendingPrompt() ?? examples[0]));
  const [promo, setPromo] = useState<Promo>(read.promo);
  const [run, setRun] = useState(0);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  /** Every change to the promo goes through here, so "Saved"/"Copied" never carry over to a different promo. */
  const updatePromo = (next: Promo) => {
    setPromo(next);
    setSaved(false);
    setCopied(false);
  };
  const timers = useRef<number[]>([]);

  const advance = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [window.setTimeout(() => setPhase("checking"), READ_MS), window.setTimeout(() => setPhase("done"), READ_MS + CHECK_MS)];
  };

  // Arriving from Home with a prompt, the page starts in "reading"; schedule the rest. Keyed off the initial state
  // (not the store) so React's dev double-mount re-schedules instead of stalling.
  const arrivedReading = useRef(phase === "reading");
  useEffect(() => {
    clearPendingPrompt();
    if (arrivedReading.current) advance();
    return () => timers.current.forEach(clearTimeout);
  }, []);

  function submit(value = text) {
    const r = understandPromo(value);
    setText(value);
    setRead(r);
    updatePromo(r.promo);
    setRun((n) => n + 1);
    setPhase("reading");
    advance();
  }

  const result = checkPromo(promo);
  const fixes = suggestFixes(promo);
  const worst = result.worst;
  // Orders that don't get the voucher but are under the rule anyway: a pricing problem, not this promo's.
  const underWithoutVoucher = result.results.filter((r) => !r.eligible && r.net_rp < r.target_rp);
  const fees = worst?.steps.filter((s) => s.kind === "fee") ?? [];
  // "the admin fee {Admin fee 8%}, the free-shipping programme {…} and the processing fee {…}"
  const feeList = new Intl.ListFormat("en", { type: "conjunction" }).format(
    fees.map((f) => `the ${f.label.replace(/\s[\d.]+%$/, "").toLowerCase()} {${f.label}}`),
  );
  const template = worst
    ? `On ${worst.cart.label}, ${worst.discount_rp > 0 ? "your voucher takes {Your voucher}. Then " : "there is no voucher, yet "}${feeList} go to ${channelLabel[promo.channel]}, and the products cost {Product cost (HPP)}. The order ends at {net}.`
    : "";
  const chart = result.results.map((r) => ({
    name: r.cart.label.replace(/ \(.*\)/, ""),
    margin: Number(((r.net_rp / (r.cart.gross_rp - r.discount_rp)) * 100).toFixed(1)),
    fill: !r.eligible ? chartColor.neutral : r.ok ? chartColor.primary : chartColor.loss,
  }));
  const shown = phase !== "idle";

  return (
    <>
      <PageHeader
        title="Check a promo before you publish it."
        description="Describe it the way you'd message your team. The AI works out the details, then MarginProof checks every kind of order it could create against your real product costs and marketplace fees."
      />

      {/* Composer */}
      <div className="mb-6 animate-rise rounded-card border border-hairline bg-white p-4 transition-[border-color,box-shadow] duration-160 ease-out focus-within:border-blue/50 focus-within:shadow-[0_0_0_3px_var(--color-blue-soft)]">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
          }}
          rows={2}
          aria-label="Describe your promo"
          placeholder="e.g. Voucher 15% maks Rp30rb, min belanja Rp50rb di Shopee"
          className="w-full resize-none bg-transparent text-[16px] leading-relaxed outline-none placeholder:text-faint"
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {examples.map((ex) => (
              <button
                key={ex}
                onClick={() => submit(ex)}
                className="max-w-[260px] truncate rounded-full border border-hairline bg-wash px-3 py-1 text-[12.5px] text-body transition-[background-color,border-color,transform] duration-160 ease-out hover:border-hairline-strong hover:bg-white active:scale-[.97]"
              >
                {ex}
              </button>
            ))}
          </div>
          <Button icon={AiIcon} onClick={() => submit()} disabled={!text.trim() || phase === "reading" || phase === "checking"}>
            Check with AI
          </Button>
        </div>
      </div>

      {shown && (
        <div key={run} className="grid items-start gap-4 lg:grid-cols-[0.85fr_1.15fr]">
          {/* What the AI understood */}
          <section className="animate-rise rounded-card border border-hairline bg-white">
            <header className="flex items-center gap-2 border-b border-hairline px-5 py-3.5">
              <AiIcon size={16} className="text-blue" />
              <h2 className="text-[14.5px] font-semibold tracking-[-0.02em]">What the AI understood</h2>
            </header>
            <div className="px-5 py-4">
              <ReadSentence text={text} understood={read.understood} animate={phase === "reading" || run > 0} />
              <div className="mt-4 rounded-panel border border-hairline px-3.5 py-1">
                <Field label="Where" htmlFor="promo-where">
                  <Select value={promo.channel} onValueChange={(v) => updatePromo({ ...promo, channel: v as PromoChannel })}>
                    <SelectTrigger id="promo-where" size="sm" className="w-[148px]">
                      <SelectValue>{(v) => channelLabel[v as PromoChannel]}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(channelLabel) as PromoChannel[]).map((c) => (
                        <SelectItem key={c} value={c} label={channelLabel[c]}>
                          {channelLabel[c]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Discount (%)" htmlFor="promo-pct">
                  <Input id="promo-pct" type="number" min={1} max={90} value={promo.pct} onChange={(e) => updatePromo({ ...promo, pct: Math.min(90, Math.max(0, Number(e.target.value) || 0)) })} className={numberCls} />
                </Field>
                <Field label="Max discount (Rp)" htmlFor="promo-cap">
                  <Input id="promo-cap" type="number" min={0} step={1000} value={promo.cap_rp ?? ""} placeholder="No cap" onChange={(e) => updatePromo({ ...promo, cap_rp: Number(e.target.value) > 0 ? Number(e.target.value) : null })} className={numberCls} />
                </Field>
                <Field label="Minimum spend (Rp)" htmlFor="promo-min">
                  <Input id="promo-min" type="number" min={0} step={1000} value={promo.minSpend_rp} onChange={(e) => updatePromo({ ...promo, minSpend_rp: Math.max(0, Number(e.target.value) || 0) })} className={numberCls} />
                </Field>
                {promo.exclude.length > 0 && (
                  <Field label="Left out">
                    <span className="text-[13.5px] font-medium">{promo.exclude.map((c) => classLabel[c]).join(", ")}</span>
                  </Field>
                )}
              </div>
              <p className="mt-3 text-[12.5px] text-muted">Assumed: you pay for the voucher (a shop voucher). Change any value and the check re-runs instantly.</p>
            </div>
          </section>

          {/* Verdict */}
          <section className="animate-rise rounded-card border border-hairline bg-white" style={{ animationDelay: "80ms" }}>
            {phase !== "done" ? (
              <div className="px-5 py-10">
                <p className="text-[15px] font-medium">{phase === "reading" ? "Reading your promo…" : `Checking ${result.results.length} kinds of orders on ${channelLabel[promo.channel]} fees…`}</p>
                <div className="mt-4 h-1 overflow-hidden rounded-full bg-wash">
                  <div
                    key={phase}
                    className="h-full origin-left animate-fill rounded-full bg-blue"
                    style={{ "--fill-duration": `${phase === "reading" ? READ_MS : CHECK_MS}ms` } as React.CSSProperties}
                  />
                </div>
                <p className="mt-3 text-[12.5px] text-muted">The AI only reads the words. The margin maths is done by the solver.</p>
              </div>
            ) : (
              <div className="px-5 py-5">
                <div key={`${result.safe}-${result.failing.length}`} className="animate-settle">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={result.safe ? "safe" : "loss"}>{result.safe ? "Passes your 10% rule" : "Loses money"}</Badge>
                    <DemoPill />
                  </div>
                  <p className="mt-3 text-[22px] display">
                    {result.safe
                      ? "Every order that gets this voucher keeps your 10% margin."
                      : `${result.failing.length} of ${result.results.length} kinds of orders break your 10% rule.`}
                  </p>
                  <p className="mt-1 text-[13.5px] text-muted">
                    {result.safe
                      ? `Checked on ${channelLabel[promo.channel]} fees with your product costs.`
                      : `Worst: ${worst!.cart.label}, ending at ${formatRp(worst!.net_rp)}.`}
                  </p>
                  {underWithoutVoucher.length > 0 && (
                    <p className="mt-2 rounded-[8px] bg-review-bg px-3 py-2 text-[12.5px] text-review">
                      Not caused by this promo: {underWithoutVoucher.length} kind{underWithoutVoucher.length > 1 ? "s" : ""} of order already{" "}
                      {underWithoutVoucher.length > 1 ? "sit" : "sits"} under 10% without the voucher ({underWithoutVoucher.map((r) => r.cart.label).join("; ")}). Check those prices in Safe prices.
                    </p>
                  )}
                </div>

                <div className="mt-4">
                  <p className="mb-2 text-[12px] font-medium text-muted">Net margin per kind of order · dashed line is your 10% rule</p>
                  <ChartContainer config={marginConfig} className="h-[230px]">
                    <BarChart data={chart} layout="vertical" margin={{ left: 0, right: 16, top: 0 }}>
                      <CartesianGrid horizontal={false} stroke="var(--color-hairline)" />
                      <XAxis type="number" {...axis} domain={[-10, 40]} ticks={[-10, 0, 10, 20, 30, 40]} tickFormatter={pctTick} />
                      <YAxis type="category" dataKey="name" {...axis} width={190} interval={0} />
                      <ReferenceLine x={0} stroke="var(--color-hairline-strong)" />
                      <ReferenceLine x={10} stroke={chartColor.primary} strokeDasharray="4 4" />
                      <ChartTooltip cursor={{ fill: "var(--color-wash)" }} content={<ChartTooltipContent format={(v) => formatPct(v)} />} />
                      <Bar dataKey="margin" radius={5} barSize={13} {...motion}>
                        {chart.map((d) => (
                          <Cell key={d.name} fill={d.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ChartContainer>
                  <p className="mt-1 flex flex-wrap gap-x-4 text-[12px] text-muted">
                    <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-[3px] bg-loss" />Breaks the rule</span>
                    <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-[3px] bg-blue" />Fine</span>
                    <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-[3px]" style={{ background: chartColor.neutral }} />Doesn&apos;t qualify for the promo</span>
                  </p>
                </div>

                {result.safe && JSON.stringify(promo) !== JSON.stringify(read.promo) && (
                  <div className="mt-4 animate-settle rounded-panel border border-safe/25 bg-safe-bg/50 p-4">
                    <p className="text-[12.5px] font-medium text-safe">Your promo, adjusted to pass your 10% rule</p>
                    <p className="mt-1 text-[15px] font-medium text-ink">{promoToText(promo)}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button variant="secondary" icon={copied ? Check : Copy} className="h-9 px-3 text-[13px]" onClick={() => copy(promoToText(promo), setCopied)}>
                        {copied ? "Copied" : "Copy for Seller Centre"}
                      </Button>
                      <Button icon={saved ? Check : undefined} className="h-9 px-3 text-[13px]" disabled={saved} onClick={() => setSaved(true)}>
                        {saved ? "Saved to Your promos" : "Save to Your promos"}
                      </Button>
                    </div>
                  </div>
                )}

                {worst && (
                  <div className="mt-4 rounded-panel border border-hairline bg-wash/50 p-4">
                    <p className="mb-1.5 flex items-center gap-1.5 text-[12px] text-muted">
                      <AiIcon size={14} className="text-blue" />
                      <span className="font-medium text-body">Why the worst order loses</span>· numbers from the solver
                    </p>
                    <Explanation template={template} steps={worst.steps} targetPct={10} lang="en" className="text-[14.5px]" />
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Ways to make it pass */}
          {phase === "done" && !result.safe && (
            <section className="animate-rise lg:col-span-2" style={{ animationDelay: "120ms" }}>
              <p className="mb-2.5 text-[13.5px] font-medium">
                Ways to make it pass <span className="font-normal text-muted">· each one re-checked on every kind of order</span>
              </p>
              <div className="grid gap-3 md:grid-cols-3">
                {fixes.map((f) => {
                  const title =
                    f.kind === "minSpend"
                      ? `Raise the minimum spend to ${formatRp(f.value)}`
                      : f.kind === "exclude"
                        ? `Leave ${f.value.map((c) => classLabel[c]).join(" and ")} out`
                        : f.value
                          ? `Lower the discount to ${f.value}%`
                          : "Lowering the discount won't fix it";
                  const body =
                    f.kind === "minSpend"
                      ? `Small carts stop qualifying. Orders from ${formatRp(f.value)} still get the full ${promo.pct}%.`
                      : f.kind === "exclude"
                        ? "Everything else keeps the voucher, and those cheap items stop losing money."
                        : f.value
                          ? "Every kind of order keeps your 10% margin at this discount."
                          : "Your cheapest carts lose money even at 5%: fees and product cost already use up the margin.";
                  const usable = f.kind !== "pct" || f.value;
                  return (
                    <article key={f.kind} className={cx("flex flex-col rounded-card border bg-white p-4", usable ? "border-hairline" : "border-dashed border-hairline-strong bg-wash/40")}>
                      <p className="flex items-center gap-1.5 text-[14.5px] font-semibold tracking-[-0.02em]">
                        {usable ? <ShieldCheck size={16} className="shrink-0 text-safe" /> : <TrendingDown size={16} className="shrink-0 text-muted" />}
                        {title}
                      </p>
                      <p className="mt-1.5 flex-1 text-[13.5px] text-muted">{body}</p>
                      {usable && f.promo && (
                        <Button variant="secondary" icon={Check} className="mt-3 h-9 self-start px-3 text-[13px]" onClick={() => updatePromo(f.promo!)}>
                          Use this
                        </Button>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </>
  );
}
