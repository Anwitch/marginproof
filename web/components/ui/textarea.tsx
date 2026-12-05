import * as React from "react";
import { cn } from "@/lib/cn";
import { fieldClassName } from "./input";

/** Multi-line field; grows with its content (field-sizing). */
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea data-slot="textarea" className={cn(fieldClassName, "field-sizing-content min-h-24 resize-y py-2.5 leading-relaxed", className)} {...props} />;
}

export { Textarea };
