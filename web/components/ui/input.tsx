import * as React from "react";
import { cn } from "@/lib/cn";

/** Field: 40 px, radius 10, hairline-strong border, blue focus ring. */
export const fieldClassName =
  "w-full min-w-0 rounded-control border border-hairline-strong bg-white px-3 text-[14px] text-ink transition-[border-color,box-shadow] duration-160 ease-out outline-none placeholder:text-faint focus-visible:border-blue focus-visible:shadow-[0_0_0_3px_var(--color-blue-soft)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-40 aria-invalid:border-loss aria-invalid:shadow-[0_0_0_3px_var(--color-loss-bg)]";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return <input type={type} data-slot="input" className={cn(fieldClassName, "h-10 py-2 tabular-nums", className)} {...props} />;
}

export { Input };
