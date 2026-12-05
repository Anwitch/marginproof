import * as React from "react";
import Link from "next/link";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/cn";

/*
  Button (cva variants, asChild, pending state):
  one blue for the primary action, 40 px / radius 10, weight 500. Press answers on press: scale .97 in 100 ms, back in 160 ms.
*/
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-control border border-transparent font-medium whitespace-nowrap select-none transition-[scale,background-color,border-color,color] duration-160 ease-out active:scale-97 active:duration-100 disabled:pointer-events-none disabled:opacity-40 aria-busy:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        primary: "bg-blue text-white hover:bg-blue-hover",
        secondary: "border-hairline-strong bg-white text-ink hover:bg-wash",
        ghost: "text-muted hover:bg-wash hover:text-ink",
        link: "h-auto px-0 text-blue underline-offset-4 hover:underline active:scale-100",
        destructive: "bg-loss text-white hover:bg-loss/90",
      },
      size: {
        default: "h-10 px-[18px] text-[14px]",
        sm: "h-9 px-3.5 text-[13.5px]",
        xs: "h-8 gap-1.5 px-3 text-[13px] [&_svg:not([class*='size-'])]:size-3.5",
        icon: "size-9",
        "icon-sm": "size-7 rounded-[8px] [&_svg:not([class*='size-'])]:size-3.5",
      },
    },
    // A ghost button is a quiet inline action: compact unless a size is asked for.
    compoundVariants: [{ variant: "ghost", size: "default", class: "h-8 gap-1.5 px-3 text-[13px] [&_svg:not([class*='size-'])]:size-3.5" }],
    defaultVariants: { variant: "primary", size: "default" },
  },
);

type IconLike = React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    /** Leading icon (Lucide or the MarginProof set). */
    icon?: IconLike;
    /** Shows a spinner and this label ("Checking…"). The button keeps its width. */
    pending?: boolean;
    pendingLabel?: React.ReactNode;
  };

function Button({ className, variant, size, asChild = false, icon: Icon, pending = false, pendingLabel, children, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  const content = (
    <>
      {Icon && <Icon />}
      {children}
    </>
  );
  return (
    <Comp
      data-slot="button"
      data-variant={variant ?? "primary"}
      aria-busy={pending || undefined}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {asChild ? (
        children
      ) : pendingLabel === undefined ? (
        content
      ) : (
        // Both labels share one grid cell, so the wider one sets the width.
        <span className="grid *:col-start-1 *:row-start-1 *:inline-flex *:items-center *:justify-center *:gap-2">
          <span className={cn(pending && "invisible")}>{content}</span>
          <span className={cn(!pending && "invisible")} aria-hidden={!pending}>
            <LoaderCircle className="animate-spin [animation-duration:800ms]" aria-hidden="true" />
            {pendingLabel}
          </span>
        </span>
      )}
    </Comp>
  );
}

/** A link that looks like a button (never nest a <button> in an <a>). */
function ButtonLink({ href, variant, size, icon: Icon, className, children }: { href: string; icon?: IconLike; className?: string; children: React.ReactNode } & VariantProps<typeof buttonVariants>) {
  return (
    <Link href={href} data-slot="button" className={cn(buttonVariants({ variant, size }), className)}>
      {Icon && <Icon />}
      {children}
    </Link>
  );
}

export { Button, ButtonLink, buttonVariants };
