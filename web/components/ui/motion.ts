// Shared motion for the UI kit: custom curves, short durations, interruptible springs.
// Springs are critically damped (bounce 0): they follow interruptions without overshoot.
import type { Transition } from "motion/react";

/** The --ease-out curve, for fades. */
export const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/** Default for anything a press moves (thumbs, pills). ~250 ms settle. */
export const SPRING: Transition = { type: "spring", bounce: 0, duration: 0.25 };

export const FADE: Transition = { duration: 0.15, ease: EASE_OUT };

/** Reduced motion: no movement, only a short fade. */
export const INSTANT: Transition = { duration: 0 };

/**
 * Menus, selects and popovers: grow out of their trigger (scale .96 + fade) and leave the same way a little faster.
 * Set transformOrigin to the primitive's own variable (var(--radix-<name>-content-transform-origin)).
 */
export const POPUP = {
  hidden: { opacity: 0, scale: 0.96 },
  shown: { opacity: 1, scale: 1 },
  enter: { opacity: FADE, scale: { type: "spring", bounce: 0, duration: 0.2 } } satisfies Transition,
  exit: { duration: 0.12, ease: EASE_OUT } satisfies Transition,
};
