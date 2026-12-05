"use client"

import { Slot, Tooltip as TooltipPrimitive } from "radix-ui"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import * as React from "react"

import { cn } from "@/lib/cn"
import { EASE_OUT } from "./motion"

// Tooltip (Radix + Motion): pops out of its trigger, neighbours open instantly.
// Ink surface, off-white 12.5 px / 500 text, radius 8, a soft shadow.
const tooltipThemeClassName = "[--tt-surface:#14161c] [--tt-foreground:rgb(255_255_255/0.94)]"

const tooltipContentClassName =
  "pointer-events-none relative z-[400] max-w-64 whitespace-normal rounded-[8px] bg-[color:var(--tt-surface)] px-2.5 py-1.5 font-medium text-[12.5px] text-[color:var(--tt-foreground)] leading-[1.35] shadow-[0_8px_24px_rgb(20_22_28/0.18)]"

// 12 × 6px with a rounded tip. Radix places it on the trigger's center and turns it to face the trigger, even when
// the tooltip shifts at a screen edge. The path starts 1px inside the body so no hairline shows at the seam.
const ARROW_WIDTH = 12
const ARROW_HEIGHT = 6
const TOOLTIP_GAP = 10


type Side = "top" | "bottom" | "left" | "right"
type TooltipTriggerElement = React.ReactElement<{
  "aria-describedby"?: string
}>

export interface TooltipProps {
  children: TooltipTriggerElement
  content: string
  side?: Side
  delay?: number
  className?: string
}

const MAX_TOOLTIP_CHARACTERS = 80

// Shared by every tooltip: for a moment after one closes, the next skips the 150ms wait (moving along the
// sidebar rail or a toolbar). It still pops in, so each one is clearly tied to its own trigger.
const NEIGHBOUR_WINDOW_MS = 300
let warmUntil = 0

function isTooltipTriggerElement(node: React.ReactNode): node is TooltipTriggerElement {
  return React.isValidElement(node) && node.type !== React.Fragment
}

function mergeDescribedBy(...ids: Array<string | undefined>) {
  const merged = ids.filter(Boolean).join(" ")

  return merged.length > 0 ? merged : undefined
}

export function Tooltip({ children, content, side = "top", delay = 0.15, className }: TooltipProps) {
  const [open, setOpen] = React.useState(false)
  const reduce = useReducedMotion()
  const timeoutRef = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const tooltipId = React.useId()
  const normalizedContent = content.trim()

  if (!isTooltipTriggerElement(children)) {
    throw new Error("Tooltip expects a single element child so it can forward hover, focus, and accessibility props.")
  }

  React.useEffect(() => {
    if (process.env.NODE_ENV !== "production" && (normalizedContent.length > MAX_TOOLTIP_CHARACTERS || normalizedContent.includes("\n"))) {
      console.warn("Tooltip content should stay short, single-line, and non-interactive. Use Popover for longer or multiline content.")
    }
  }, [normalizedContent])

  const childAriaDescribedBy = children.props["aria-describedby"]
  const triggerDescription = open ? mergeDescribedBy(childAriaDescribedBy, tooltipId) : childAriaDescribedBy

  const handleOpenChange = (nextOpen: boolean) => {
    clearTimeout(timeoutRef.current)

    if (nextOpen) {
      if (open) {
        return
      }
      if (Date.now() < warmUntil) {
        setOpen(true)
        return
      }
      timeoutRef.current = setTimeout(() => setOpen(true), delay * 1000)
      return
    }

    if (open) {
      warmUntil = Date.now() + NEIGHBOUR_WINDOW_MS
    }
    setOpen(false)
  }

  React.useEffect(() => () => clearTimeout(timeoutRef.current), [])

  // Radix doesn't report a close while it still thinks the tooltip is closed, so a pointer that leaves during the
  // 150ms wait would let the timer open it with nothing left to close it. Cancel the pending open ourselves.
  const cancelPending = () => clearTimeout(timeoutRef.current)

  if (normalizedContent.length === 0) {
    return children
  }

  // Pops out of the trigger (a quick spring with a little overshoot) and shrinks back into it when leaving.
  // Reduced motion: fades only.
  const gone = reduce ? { opacity: 0 } : { opacity: 0, transform: "scale(0.85)" }

  return (
    <TooltipPrimitive.Provider delayDuration={0} skipDelayDuration={0}>
      {/* Not hoverable: it closes the moment the pointer leaves the trigger instead of waiting in a grace area. */}
      <TooltipPrimitive.Root delayDuration={0} disableHoverableContent onOpenChange={handleOpenChange} open={open}>
        <TooltipPrimitive.Trigger asChild>
          <Slot.Root aria-describedby={triggerDescription} onPointerLeave={cancelPending} onPointerDown={cancelPending} onBlur={cancelPending}>
            {children}
          </Slot.Root>
        </TooltipPrimitive.Trigger>

        <AnimatePresence>
          {open && (
            <TooltipPrimitive.Portal forceMount>
              <TooltipPrimitive.Content
                align="center"
                arrowPadding={6}
                asChild
                avoidCollisions
                collisionPadding={12}
                forceMount
                side={side}
                sideOffset={TOOLTIP_GAP - ARROW_HEIGHT}
              >
                <motion.div
                  initial={gone}
                  animate={{ opacity: 1, transform: "scale(1)" }}
                  exit={{ ...gone, transition: { duration: 0.12, ease: EASE_OUT } }}
                  transition={reduce ? { duration: 0.15 } : { type: "spring", duration: 0.28, bounce: 0.25 }}
                  className={cn(tooltipThemeClassName, tooltipContentClassName, className)}
                  id={tooltipId}
                  role="tooltip"
                  data-slot="tooltip"
                  style={{ transformOrigin: "var(--radix-tooltip-content-transform-origin)" }}
                >
                  <TooltipPrimitive.Arrow asChild width={ARROW_WIDTH} height={ARROW_HEIGHT}>
                    <svg
                      viewBox={`0 0 ${ARROW_WIDTH} ${ARROW_HEIGHT}`}
                      className="block overflow-visible fill-[color:var(--tt-surface)]"
                      aria-hidden="true"
                    >
                      <path d="M0 -1H12V0L7.4 4.6Q6 6 4.6 4.6L0 0Z" />
                    </svg>
                  </TooltipPrimitive.Arrow>
                  {normalizedContent}
                </motion.div>
              </TooltipPrimitive.Content>
            </TooltipPrimitive.Portal>
          )}
        </AnimatePresence>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  )
}

