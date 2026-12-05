"use client";

// Checkbox: Radix structure; the check draws itself (pathLength).
import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import { cn } from "@/lib/cn";
import { EASE_OUT, INSTANT } from "./motion";

function useControllable<T>(prop: T | undefined, defaultProp: T, onChange?: (v: T) => void) {
  const [inner, setInner] = React.useState(defaultProp);
  const controlled = prop !== undefined;
  const value = controlled ? prop : inner;
  const set = (v: T) => {
    if (!controlled) setInner(v);
    onChange?.(v);
  };
  return [value, set] as const;
}

export function Checkbox({
  checked: checkedProp,
  defaultChecked = false,
  onCheckedChange,
  className,
  ...props
}: Omit<React.ComponentProps<typeof CheckboxPrimitive.Root>, "checked" | "defaultChecked" | "onCheckedChange"> & {
  /** "indeterminate" draws a dash (some of a group is checked). Clicking it sends true. */
  checked?: boolean | "indeterminate";
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}) {
  const [checked, setChecked] = useControllable<boolean | "indeterminate">(checkedProp, defaultChecked, (v) => onCheckedChange?.(v === true));
  const mixed = checked === "indeterminate";
  const reduce = useReducedMotion();
  const draw = reduce ? INSTANT : { duration: 0.2, ease: EASE_OUT };

  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      checked={checked}
      onCheckedChange={(v) => setChecked(v === true)}
      className={cn(
        "peer grid size-[18px] shrink-0 place-items-center rounded-[5px] border border-hairline-strong bg-white text-white transition-[background-color,border-color,scale] duration-160 ease-out active:scale-90 disabled:cursor-not-allowed disabled:opacity-40 aria-invalid:border-loss data-[state=checked]:border-blue data-[state=checked]:bg-blue data-[state=indeterminate]:border-blue data-[state=indeterminate]:bg-blue",
        className,
      )}
      {...props}
    >
      <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={3.25} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <motion.path d="M20 6 9 17l-5-5" initial={false} animate={{ pathLength: checked === true ? 1 : 0, opacity: checked === true ? 1 : 0 }} transition={draw} />
        <motion.path d="M6 12h12" initial={false} animate={{ pathLength: mixed ? 1 : 0, opacity: mixed ? 1 : 0 }} transition={draw} />
      </svg>
    </CheckboxPrimitive.Root>
  );
}
