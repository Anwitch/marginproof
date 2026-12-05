import * as React from "react";
import { cn } from "@/lib/cn";

/** Key cap: sans 11 px / 500, faint, hairline border, radius 5. */
function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        "pointer-events-none inline-flex h-5 w-fit min-w-5 items-center justify-center gap-1 rounded-[5px] border border-hairline bg-white px-1.5 font-sans text-[11px] font-medium text-faint select-none in-data-[slot=tooltip]:border-white/20 in-data-[slot=tooltip]:bg-white/10 in-data-[slot=tooltip]:text-white/80",
        className,
      )}
      {...props}
    />
  );
}

export { Kbd };
