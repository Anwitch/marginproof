"use client";

import { useState } from "react";
import type { WaterfallStep } from "@/lib/types";
import { formatRp, marginOf } from "@/lib/format";
import { Button, cx, td, th } from "./ui";

type Bar = { label: string; from: number; to: number; kind: "total" | "change" | "net" };

function toBars(steps: WaterfallStep[]): Bar[] {
  const bars: Bar[] = [];
  let running = 0;
  for (const s of steps) {
    if (s.kind === "gross") {
      bars.push({ label: s.label, from: 0, to: s.amount_rp, kind: "total" });
      running = s.amount_rp;
    } else {
      bars.push({ label: s.label, from: running, to: running + s.amount_rp, kind: "change" });
      running += s.amount_rp;
    }
  }
  bars.push({ label: "Net", from: 0, to: running, kind: "net" });
  return bars;
}

/** Gross → discounts → fees → HPP → net, with the margin-rule target as a dashed line. */
export function Waterfall({ steps, targetPct, highlight }: { steps: WaterfallStep[]; targetPct: number; highlight?: string | null }) {
  const [asTable, setAsTable] = useState(false);
  const m = marginOf(steps, targetPct);
  const bars = toBars(steps);
  const hi = Math.max(...bars.map((b) => Math.max(b.from, b.to)), m.target_rp);
  const lo = Math.min(0, ...bars.map((b) => Math.min(b.from, b.to)));
  const y = (v: number) => ((hi - v) / (hi - lo)) * 100; // % from the top

  return (
    <div>
      <div className="mb-3 flex items-center gap-4">
        <p className="micro">Price and fee waterfall</p>
        <span className="num inline-flex items-center gap-1.5 text-[12px] text-muted">
          <span className="w-4 border-t-[1.5px] border-dashed border-blue" />
          {targetPct}% rule · {formatRp(m.target_rp)}
        </span>
        <Button className="ml-auto" variant="ghost" onClick={() => setAsTable((v) => !v)}>
          {asTable ? "View as chart" : "View as table"}
        </Button>
      </div>

      {asTable ? (
        <table className="w-full overflow-hidden rounded-panel border border-hairline text-[13.5px]">
          <thead>
            <tr>
              <th className={th}>Step</th>
              <th className={cx(th, "text-right")}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {steps.map((s) => (
              <tr key={s.label}>
                <td className={cx(td, "h-11")}>{s.label}</td>
                <td className={cx(td, "num h-11 text-right")}>{formatRp(s.amount_rp)}</td>
              </tr>
            ))}
            <tr>
              <td className={cx(td, "h-11 font-medium")}>Net margin</td>
              <td className={cx(td, "num h-11 text-right font-medium", m.net_rp < m.target_rp && "text-loss")}>{formatRp(m.net_rp)}</td>
            </tr>
          </tbody>
        </table>
      ) : (
        <div className="rounded-panel border border-hairline px-4 pt-8 pb-3">
          {/* bars are absolutely positioned in % of the plot height */}
          <div className="relative h-[240px]">
            {/* zero line */}
            <div className="absolute inset-x-0 border-t border-hairline" style={{ top: `${y(0)}%` }} />
            {/* target line */}
            <div className="absolute inset-x-0 z-10 border-t-[1.5px] border-dashed border-blue/80" style={{ top: `${y(m.target_rp)}%` }} />
            <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${bars.length}, minmax(0, 1fr))` }}>
              {bars.map((b, i) => {
                const top = y(Math.max(b.from, b.to));
                const height = Math.max(Math.abs(y(b.from) - y(b.to)), 0.6);
                const down = b.to < b.from;
                const below = b.kind === "net" && b.to < m.target_rp;
                const value = b.kind === "change" ? b.to - b.from : b.to;
                const labelBelow = b.kind === "net" && b.to < 0;
                return (
                  <div key={b.label} className={cx("relative transition-opacity duration-160 ease-out", highlight && highlight !== b.label && "opacity-30")}>
                    <div
                      className={cx(
                        "absolute inset-x-[18%] animate-grow",
                        b.kind === "change" ? "bg-loss/75" : below ? "bg-loss" : "bg-ink",
                        down || (b.kind === "net" && b.to < 0) ? "origin-top rounded-b-[6px]" : "origin-bottom rounded-t-[6px]",
                      )}
                      style={{ top: `${top}%`, height: `${height}%`, animationDelay: `${i * 45}ms` }}
                    />
                    <span
                      className={cx("num absolute inset-x-0 text-center text-[11.5px] font-medium whitespace-nowrap", labelBelow ? "pt-1" : "-translate-y-full pb-1", value < 0 ? "text-loss" : "text-ink")}
                      style={{ top: `${labelBelow ? top + height : top}%` }}
                    >
                      {formatRp(value)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="mt-7 grid gap-1 border-t border-hairline pt-2.5" style={{ gridTemplateColumns: `repeat(${bars.length}, minmax(0, 1fr))` }}>
            {bars.map((b) => (
              <span key={b.label} className="text-center text-[11px] leading-tight text-muted">
                {b.label}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
