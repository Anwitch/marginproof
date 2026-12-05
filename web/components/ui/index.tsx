"use client";

import { useEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { CircleSlash, Copy, Check, Info, ShieldCheck, TrendingDown, TriangleAlert, X } from "lucide-react";
import { Button } from "./button";
import { Tooltip } from "./tooltip";
import type { Tone } from "@/lib/types";

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(" ");
export { cx };

/* UI kit: Radix-based components themed to MarginProof's tokens (see ./button, ./select, …) */

export { Button, ButtonLink, buttonVariants } from "./button";
export { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from "./select";
export { Input } from "./input";
export { Textarea } from "./textarea";
export { Checkbox } from "./checkbox";
export { Tooltip } from "./tooltip";
export { Kbd } from "./kbd";

/* Badges -------------------------------------------------------------------------------------- */

const toneIcon: Record<Tone, LucideIcon> = {
  loss: TrendingDown,
  safe: ShieldCheck,
  review: TriangleAlert,
  inactive: CircleSlash,
  info: Info,
};

const toneClass: Record<Tone, string> = {
  loss: "bg-loss-bg text-loss",
  safe: "bg-safe-bg text-safe",
  review: "bg-review-bg text-review",
  inactive: "bg-inactive-bg text-inactive",
  info: "bg-info-bg text-info",
};

export const toneText: Record<Tone, string> = {
  loss: "text-loss",
  safe: "text-safe",
  review: "text-review",
  inactive: "text-inactive",
  info: "text-info",
};

export const toneDot: Record<Tone, string> = {
  loss: "bg-loss",
  safe: "bg-safe",
  review: "bg-review",
  inactive: "bg-faint",
  info: "bg-blue",
};

export function Badge({ tone, children, icon = true }: { tone: Tone; children: React.ReactNode; icon?: boolean }) {
  const Icon = toneIcon[tone];
  return (
    <span className={cx("inline-flex h-[22px] shrink-0 items-center gap-1 rounded-full px-2 text-[12px] font-medium whitespace-nowrap", toneClass[tone])}>
      {icon && <Icon size={12} strokeWidth={2} />}
      {children}
    </span>
  );
}

export const DemoPill = () => <Badge tone="info">Demo values</Badge>;

export function Pill({ children, mono }: { children: React.ReactNode; mono?: boolean }) {
  return (
    <span className={cx("inline-flex h-[26px] items-center rounded-full border border-hairline bg-white px-2.5 text-[12.5px] text-body whitespace-nowrap", mono && "font-mono text-[11.5px]")}>
      {children}
    </span>
  );
}

/* Chip and segmented control ------------------------------------------------------------------ */

export function Chip({ selected, onClick, children }: { selected?: boolean; onClick?: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={selected}
      className={cx(
        "h-[30px] rounded-full border px-3 text-[13px] transition-[background-color,border-color,color,transform] duration-160 ease-out active:scale-[.97]",
        selected ? "border-ink bg-ink text-white" : "border-hairline bg-white text-body hover:border-hairline-strong",
      )}
    >
      {children}
    </button>
  );
}

export function Segmented<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div role="radiogroup" aria-label={label} className="relative inline-grid rounded-control bg-wash p-[3px]" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      <span
        aria-hidden
        className="absolute inset-y-[3px] left-[3px] rounded-[8px] bg-white shadow-nav transition-transform duration-240 ease-in-out"
        style={{ width: `calc((100% - 6px) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
      />
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx("relative z-10 h-[30px] px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-150", o.value === value ? "text-ink" : "text-muted hover:text-ink")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* Layout pieces ------------------------------------------------------------------------------- */

export function PageHeader({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return (
    <header className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <h1 className="text-[clamp(26px,2.4vw,32px)] text-ink display">{title}</h1>
        <p className="mt-2.5 max-w-[46em] text-[15px] text-muted">{description}</p>
      </div>
      {action}
    </header>
  );
}

export function Card({ title, actions, className, children, delay = 0 }: { title?: string; actions?: React.ReactNode; className?: string; children: React.ReactNode; delay?: number }) {
  return (
    <section className={cx("animate-rise rounded-card border border-hairline bg-white", className)} style={{ animationDelay: `${delay}ms` }}>
      {title && (
        <div className="flex items-center justify-between gap-4 px-5 pt-5 pb-4">
          <h2 className="text-[16px] font-semibold tracking-[-0.02em]">{title}</h2>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: Tone }) {
  return (
    <div className="min-w-0">
      <p className="micro">{label}</p>
      <p className={cx("mt-2 text-[28px] leading-none figure", tone ? toneText[tone] : "text-ink")}>{value}</p>
      {sub && <p className="mt-2 text-[12.5px] text-muted">{sub}</p>}
    </div>
  );
}

export function StatRow({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-6 grid animate-rise grid-cols-2 gap-x-6 gap-y-6 rounded-card border border-hairline bg-white p-6 lg:grid-cols-4 [&>*+*]:lg:border-l [&>*+*]:lg:border-hairline [&>*+*]:lg:pl-6">
      {children}
    </div>
  );
}

/* Code block with copy ------------------------------------------------------------------------ */

export function CodeBlock({ code, label }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="overflow-hidden rounded-panel bg-wash">
      <div className="flex h-10 items-center justify-between border-b border-hairline px-4">
        <span className="font-mono text-[11px] text-muted">{label}</span>
        <Button variant="ghost" icon={copied ? Check : Copy} className="-mr-2" onClick={() => copy(code, setCopied)}>
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[12px] leading-relaxed text-body">{code}</pre>
    </div>
  );
}

export function copy(text: string, done?: (v: boolean) => void) {
  navigator.clipboard?.writeText(text);
  done?.(true);
  setTimeout(() => done?.(false), 1600);
}

/* Drawer (native dialog) ---------------------------------------------------------------------- */

export function Drawer({ open, onClose, title, eyebrow, children }: { open: boolean; onClose: () => void; title: string; eyebrow?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="drawer bg-white p-0 text-ink" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-label={title}>
      <div className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-hairline px-7 pt-6 pb-5">
          <div>
            {eyebrow && <p className="micro mb-2">{eyebrow}</p>}
            <h2 className="text-[20px] display">{title}</h2>
          </div>
          <Tooltip content="Close (Esc)">
            <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close" className="rounded-full">
              <X />
            </Button>
          </Tooltip>
        </div>
        <div className="flex-1 overflow-y-auto px-7 py-6">{children}</div>
      </div>
    </dialog>
  );
}

/* Table helpers ------------------------------------------------------------------------------- */

export const th = "h-9 bg-wash px-5 text-left text-[12px] font-medium text-muted";
export const td = "h-[52px] border-t border-hairline px-5 align-middle";
