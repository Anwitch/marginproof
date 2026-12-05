"use client"

import { ScrollArea as ScrollAreaPrimitive, Select as SelectPrimitive } from "radix-ui"
import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import * as React from "react"

import { cn } from "@/lib/cn"
import { POPUP } from "./motion"

/*
  Select (Radix Select + Motion): the panel grows out of its trigger, a highlight slides between rows and the check
  springs in. The trigger is a 40 px field with
  radius 10, a hairline-strong border and the blue focus ring (border + 3 px blue-soft) on focus and while open.
  The menu floats on white with radius 12, a hairline and a soft shadow. Rows are 36 px; the selected row is ink
  with a blue check. Tokens only.
*/
const selectTriggerClassName =
  "flex h-10 w-full min-w-0 touch-manipulation items-center justify-between gap-2 rounded-control border border-hairline-strong bg-white px-3 text-left text-[14px] text-ink transition-[border-color,box-shadow] duration-160 ease-out outline-none focus-visible:border-blue focus-visible:shadow-[0_0_0_3px_var(--color-blue-soft)] data-[state=open]:border-blue data-[state=open]:shadow-[0_0_0_3px_var(--color-blue-soft)] disabled:pointer-events-none disabled:opacity-40 aria-invalid:border-loss aria-invalid:shadow-[0_0_0_3px_var(--color-loss-bg)] data-placeholder:text-faint data-[size=sm]:h-8 data-[size=sm]:rounded-[8px] data-[size=sm]:px-2.5 data-[size=sm]:text-[13px]"

const selectPanelChromeClassName = "z-[300] overflow-hidden rounded-panel border border-hairline bg-white text-body shadow-[0_12px_32px_rgb(20_22_28/0.12)]"

const selectItemClassName =
  "group relative isolate flex min-h-9 cursor-pointer touch-manipulation select-none items-center gap-2 rounded-[8px] py-1.5 pr-9 pl-2.5 text-[14px] text-body outline-none data-[disabled]:pointer-events-none data-[disabled]:cursor-not-allowed data-[disabled]:text-faint data-[state=checked]:font-medium data-[state=checked]:text-ink"

const selectItemHighlightClassName = "absolute inset-0 -z-10 rounded-[inherit] bg-wash"

const selectListScrollbarClassName =
  "z-10 flex w-2 shrink-0 touch-none select-none bg-transparent p-px opacity-0 transition-opacity duration-150 data-[state=visible]:pointer-events-auto data-[state=visible]:opacity-100"

const selectListThumbClassName = "relative rounded-full bg-hairline-strong"

const MAX_MENU_HEIGHT = 320
const INSTANT_CLOSE_TRANSITION = { duration: 0 } as const
const POPUP_TRANSFORM_ORIGIN = "var(--radix-select-content-transform-origin, top center)"
const CHECK_SPRING = {
  type: "spring",
  stiffness: 520,
  damping: 28,
  mass: 0.55,
} as const
const PRESS_SPRING = {
  type: "spring",
  stiffness: 560,
  damping: 32,
  mass: 0.48,
} as const

type SelectRootProps = React.ComponentPropsWithoutRef<typeof SelectPrimitive.Root>

type SelectProps = Omit<
  SelectRootProps,
  "children" | "defaultOpen" | "defaultValue" | "onOpenChange" | "onValueChange" | "open" | "value"
> & {
  children?: React.ReactNode
  defaultOpen?: SelectRootProps["defaultOpen"]
  defaultValue?: SelectRootProps["defaultValue"]
  onOpenChange?: SelectRootProps["onOpenChange"]
  onValueChange?: SelectRootProps["onValueChange"]
  open?: SelectRootProps["open"]
  value?: SelectRootProps["value"]
}

type SelectContextValue = {
  activeHighlightId: string
  activeValue?: string
  open: boolean
  selectedValue?: string
  setActiveValue: React.Dispatch<React.SetStateAction<string | undefined>>
  skipExitAnimationRef: React.MutableRefObject<boolean>
}

const RESIZE_OBSERVER_LOOP_ERROR = /ResizeObserver loop(?:\s+\w+)*|ResizeObserver loop limit exceeded/i

let resizeObserverPatchCount = 0
let nativeResizeObserver: typeof ResizeObserver | undefined

function isResizeObserverLoopError(message: string) {
  return RESIZE_OBSERVER_LOOP_ERROR.test(message)
}

function patchResizeObserverLoop() {
  if (typeof ResizeObserver === "undefined") {
    return
  }

  if (resizeObserverPatchCount === 0) {
    nativeResizeObserver = window.ResizeObserver
    window.ResizeObserver = class PatchedResizeObserver extends nativeResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        super((entries, observer) => {
          requestAnimationFrame(() => {
            callback(entries, observer)
          })
        })
      }
    }
  }

  resizeObserverPatchCount += 1
}

function restoreResizeObserverLoopPatch() {
  if (resizeObserverPatchCount === 0) {
    return
  }

  resizeObserverPatchCount -= 1

  if (resizeObserverPatchCount === 0 && nativeResizeObserver) {
    window.ResizeObserver = nativeResizeObserver
    nativeResizeObserver = undefined
  }
}

function useSuppressResizeObserverLoopError() {
  React.useEffect(() => {
    const onError = (event: ErrorEvent) => {
      if (!isResizeObserverLoopError(event.message)) {
        return
      }

      event.preventDefault()
      event.stopImmediatePropagation()
    }

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const message = event.reason instanceof Error ? event.reason.message : String(event.reason ?? "")

      if (!isResizeObserverLoopError(message)) {
        return
      }

      event.preventDefault()
      event.stopImmediatePropagation()
    }

    patchResizeObserverLoop()
    window.addEventListener("error", onError, true)
    window.addEventListener("unhandledrejection", onUnhandledRejection, true)

    return () => {
      restoreResizeObserverLoopPatch()
      window.removeEventListener("error", onError, true)
      window.removeEventListener("unhandledrejection", onUnhandledRejection, true)
    }
  }, [])
}

const SelectContext = React.createContext<SelectContextValue | null>(null)

function useSelectContext(componentName: string) {
  const context = React.useContext(SelectContext)

  if (!context) {
    throw new Error(`${componentName} must be used inside Select`)
  }

  return context
}

/** The panel's enter and exit (motion.ts POPUP): out of the trigger and back, no slide. */
const popupMotion = {
  animate: POPUP.shown,
  closed: POPUP.hidden,
  openTransition: POPUP.enter,
  closedTransition: POPUP.exit,
}

const chevronTransition = {
  type: "spring" as const,
  stiffness: 360,
  damping: 32,
  mass: 0.82,
}

const HIGHLIGHT_SPRING = {
  type: "spring" as const,
  stiffness: 380,
  damping: 41,
  mass: 0.82,
}

function composeEventHandlers<Event extends React.SyntheticEvent>(
  originalEventHandler: ((event: Event) => void) | undefined,
  eventHandler: (event: Event) => void,
) {
  return (event: Event) => {
    originalEventHandler?.(event)
    eventHandler(event)
  }
}

function isEmptySelectValue(value: string | undefined | null) {
  return value == null || value === ""
}

function toPrimitiveSelectValue(value: string | undefined | null) {
  return isEmptySelectValue(value) ? undefined : value
}

const selectValueClassName = "flex min-w-0 flex-1 items-center gap-2 truncate text-left [&_svg]:shrink-0"

function resolveItemContent({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) {
  if (!icon) {
    return children
  }

  return (
    <>
      {icon}
      {children}
    </>
  )
}

function resolveItemText({
  children,
  label,
  textValue,
  value,
}: {
  children?: React.ReactNode
  label?: string
  textValue?: string
  value: string
}) {
  return label ?? textValue ?? (typeof children === "string" ? children : undefined) ?? value
}

function Select(allProps: SelectProps) {
  const { children, defaultOpen = false, defaultValue, onOpenChange, onValueChange, open: openProp, value: valueProp, ...props } = allProps
  const skipExitAnimationRef = React.useRef(false)
  const isOpenControlled = openProp !== undefined
  const isValueControlled = Object.hasOwn(allProps, "value")
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen)
  const [uncontrolledValue, setUncontrolledValue] = React.useState<SelectRootProps["value"]>(defaultValue)
  const [activeValue, setActiveValue] = React.useState<string | undefined>()
  // Stagger order for the open list: items claim the next index as they mount; reset on every open.
  const open = isOpenControlled ? openProp : uncontrolledOpen
  const selectedValue = isValueControlled ? valueProp : uncontrolledValue
  const activeHighlightId = React.useId()

  useSuppressResizeObserverLoopError()

  const handleOpenChange = React.useCallback<NonNullable<SelectRootProps["onOpenChange"]>>(
    (nextOpen) => {
      if (nextOpen) {
        skipExitAnimationRef.current = false
      }

      if (!isOpenControlled) {
        setUncontrolledOpen(nextOpen)
      }

      if (!nextOpen) {
        setActiveValue(undefined)
      }

      onOpenChange?.(nextOpen)
    },
    [isOpenControlled, onOpenChange],
  )

  const handleValueChange = React.useCallback<NonNullable<SelectRootProps["onValueChange"]>>(
    (nextValue) => {
      if (!isValueControlled) {
        setUncontrolledValue(nextValue)
      }

      onValueChange?.(nextValue)
    },
    [isValueControlled, onValueChange],
  )

  const contextValue = React.useMemo<SelectContextValue>(
    () => ({
      activeHighlightId,
      activeValue,
      open,
      selectedValue,
      setActiveValue,
      skipExitAnimationRef,
    }),
    [activeHighlightId, activeValue, open, selectedValue],
  )

  return (
    <SelectContext.Provider value={contextValue}>
      <SelectPrimitive.Root
        {...props}
        defaultValue={isValueControlled ? undefined : defaultValue}
        onOpenChange={handleOpenChange}
        onValueChange={handleValueChange}
        open={open}
        {...(isValueControlled ? { value: toPrimitiveSelectValue(valueProp) } : {})}
      >
        {children}
      </SelectPrimitive.Root>
    </SelectContext.Provider>
  )
}

function SelectGroup({ className, ...props }: React.ComponentPropsWithoutRef<typeof SelectPrimitive.Group>) {
  return <SelectPrimitive.Group className={cn("space-y-1 pt-2 first:pt-0", className)} data-slot="select-group" {...props} />
}

type SelectValueProps = Omit<React.ComponentPropsWithoutRef<typeof SelectPrimitive.Value>, "children"> & {
  children?: React.ReactNode | ((value: string | undefined) => React.ReactNode)
}

function SelectValue({ children, className, placeholder, ...props }: SelectValueProps) {
  const { selectedValue } = useSelectContext("SelectValue")
  const hasValue = !isEmptySelectValue(selectedValue)
  // asChild is dropped on purpose: the value renders its own span.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { asChild: _asChild, ...valueProps } = props
  const resolvedValue = hasValue && typeof selectedValue === "string" ? selectedValue : undefined
  const resolvedChildren = typeof children === "function" ? children(resolvedValue) : children

  // The text sits in its own block: an ellipsis only shows on text a block holds, not on a flex row's own text.
  if (!hasValue) {
    return (
      <span
        className={cn(selectValueClassName, "text-muted", className)}
        data-placeholder=""
        data-slot="select-value"
        {...valueProps}
      >
        <span className="min-w-0 truncate">{placeholder}</span>
      </span>
    )
  }

  return (
    <span className={cn(selectValueClassName, className)} data-slot="select-value" title={resolvedValue} {...valueProps}>
      <span className="min-w-0 truncate">{resolvedChildren ?? resolvedValue}</span>
    </span>
  )
}

function SelectFieldChrome({
  children,
  className,
  description,
  descriptionClassName,
  descriptionId,
  label,
  labelClassName,
  triggerId,
}: {
  children: React.ReactNode
  className?: string
  description?: React.ReactNode
  descriptionClassName?: string
  descriptionId?: string
  label?: React.ReactNode
  labelClassName?: string
  triggerId: string
}) {
  if (!(label || description)) {
    return <>{children}</>
  }

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      {label ? (
        <label className={cn("text-[13px] font-medium text-body", labelClassName)} htmlFor={triggerId}>
          {label}
        </label>
      ) : null}
      {description ? (
        <p className={cn("-mt-1 text-xs text-muted", descriptionClassName)} id={descriptionId}>
          {description}
        </p>
      ) : null}
      {children}
    </div>
  )
}

function SelectTrigger({
  children,
  className,
  description,
  descriptionClassName,
  id: idProp,
  label,
  labelClassName,
  size = "default",
  ...props
}: React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger> & {
  description?: React.ReactNode
  descriptionClassName?: string
  label?: React.ReactNode
  labelClassName?: string
  size?: "sm" | "default"
}) {
  const { open } = useSelectContext("SelectTrigger")
  const generatedId = React.useId()
  const triggerId = idProp ?? generatedId
  const descriptionId = description ? `${triggerId}-description` : undefined
  const hasFieldChrome = Boolean(label || description)
  const describedBy = [props["aria-describedby"], descriptionId].filter(Boolean).join(" ")

  return (
    <SelectFieldChrome
      className={hasFieldChrome ? className : undefined}
      description={description}
      descriptionClassName={descriptionClassName}
      descriptionId={descriptionId}
      label={label}
      labelClassName={labelClassName}
      triggerId={triggerId}
    >
      <SelectPrimitive.Trigger asChild {...props}>
        <button
          aria-describedby={describedBy || undefined}
          className={cn(selectTriggerClassName, hasFieldChrome ? undefined : className)}
          data-size={size}
          data-slot="select-trigger"
          id={triggerId}
          type="button"
        >
          {children}
          <SelectPrimitive.Icon asChild>
            <motion.span animate={{ rotate: open ? 180 : 0 }} className="shrink-0" transition={chevronTransition}>
              <ChevronDownIcon className="size-4 text-muted" aria-hidden="true" />
            </motion.span>
          </SelectPrimitive.Icon>
        </button>
      </SelectPrimitive.Trigger>
    </SelectFieldChrome>
  )
}

function SelectContent({
  align = "start",
  avoidCollisions = true,
  children,
  className,
  collisionPadding = 12,
  position = "popper",
  side = "bottom",
  sideOffset = 8,
  style,
  ...props
}: React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>) {
  const { open, setActiveValue, skipExitAnimationRef } = useSelectContext("SelectContent")
  const panelVariants = {
    closed: {
      ...popupMotion.closed,
      transition: popupMotion.closedTransition,
    },
    closedInstant: {
      ...popupMotion.closed,
      transition: INSTANT_CLOSE_TRANSITION,
    },
    open: {
      ...popupMotion.animate,
      transition: popupMotion.openTransition,
    },
  }

  return (
    <AnimatePresence
      custom={skipExitAnimationRef}
      onExitComplete={() => {
        skipExitAnimationRef.current = false
      }}
    >
      {open ? (
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            {...({
              align,
              asChild: true,
              avoidCollisions,
              collisionPadding,
              position,
              side,
              sideOffset,
              ...props,
            } as React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>)}
          >
            <div
              className="z-[300]"
              style={{
                width: "var(--radix-select-trigger-width)",
                ...style,
              }}
            >
              <motion.div
                animate="open"
                className={cn(selectPanelChromeClassName, "flex transform-gpu flex-col", className)}
                custom={skipExitAnimationRef}
                data-slot="select-content"
                exit={
                  ((custom: React.MutableRefObject<boolean>): "closed" | "closedInstant" =>
                    custom.current ? "closedInstant" : "closed") as never
                }
                initial="closed"
                style={{ transformOrigin: POPUP_TRANSFORM_ORIGIN }}
                variants={panelVariants}
              >
                <SelectScrollUpButton />
                <motion.div className="relative min-h-0 flex-1" layoutRoot>
                  <ScrollAreaPrimitive.Root
                    className="relative flex min-h-0 flex-1 flex-col"
                    scrollHideDelay={100}
                    style={{
                      maxHeight: `min(var(--radix-select-content-available-height), ${MAX_MENU_HEIGHT}px)`,
                    }}
                    type="hover"
                  >
                    {/* Radix lays the viewport's content out as a table, which grows to its longest item; a block keeps
                        the list the trigger's width so long items truncate. */}
                    <ScrollAreaPrimitive.Viewport className="min-h-0 flex-1 overscroll-contain outline-none [&>div]:block!">
                      <SelectPrimitive.Viewport
                        className="p-1.5"
                        onPointerLeave={() => {
                          setActiveValue(undefined)
                        }}
                      >
                        {children}
                      </SelectPrimitive.Viewport>
                    </ScrollAreaPrimitive.Viewport>
                    <ScrollAreaPrimitive.Scrollbar className={selectListScrollbarClassName} orientation="vertical">
                      <ScrollAreaPrimitive.Thumb className={selectListThumbClassName} />
                    </ScrollAreaPrimitive.Scrollbar>
                  </ScrollAreaPrimitive.Root>
                </motion.div>
                <SelectScrollDownButton />
              </motion.div>
            </div>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      ) : null}
    </AnimatePresence>
  )
}

function SelectLabel({ className, ...props }: React.ComponentPropsWithoutRef<typeof SelectPrimitive.Label>) {
  return (
    <SelectPrimitive.Label
      className={cn("px-2.5 pt-2 pb-1 text-[12px] font-medium text-muted", className)}
      data-slot="select-label"
      {...props}
    />
  )
}

function SelectItem({
  children,
  className,
  disabled = false,
  icon,
  label,
  textValue,
  value,
  ...props
}: React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item> & {
  icon?: React.ReactNode
  label?: string
  textValue?: string
}) {
  const { activeHighlightId, activeValue, selectedValue, setActiveValue, skipExitAnimationRef } = useSelectContext("SelectItem")
  const resolvedText = resolveItemText({ children, label, textValue, value })
  const itemContent = resolveItemContent({
    children: <span className="min-w-0 truncate">{children ?? resolvedText}</span>,
    icon,
  })
  const isActive = !disabled && value === activeValue
  const isSelected = value === selectedValue

  return (
    <SelectPrimitive.Item
      asChild
      disabled={disabled}
      onSelect={() => {
        skipExitAnimationRef.current = true
      }}
      textValue={resolvedText}
      value={value}
      {...props}
    >
      <motion.div
        aria-disabled={disabled || undefined}
        className={cn("transform-gpu", selectItemClassName, disabled && "pointer-events-none cursor-not-allowed text-faint", className)}
        data-disabled={disabled ? "" : undefined}
        layout={false}
        onMouseEnter={composeEventHandlers(props.onMouseEnter, () => {
          if (!disabled) {
            setActiveValue(value)
          }
        })}
        onPointerMove={composeEventHandlers(props.onPointerMove, () => {
          if (!disabled) {
            setActiveValue(value)
          }
        })}
        transition={PRESS_SPRING}
        whileTap={disabled ? undefined : { scale: 0.96 }}
      >
        {isActive ? (
          <motion.span
            className={selectItemHighlightClassName}
            initial={false}
            layoutId={activeHighlightId}
            transition={HIGHLIGHT_SPRING}
          />
        ) : null}
        <SelectPrimitive.ItemText asChild>
          <span className="relative z-10 flex min-w-0 flex-1 items-center gap-2 text-left [&_svg]:shrink-0" title={resolvedText}>
            {itemContent}
          </span>
        </SelectPrimitive.ItemText>
        <span className="pointer-events-none absolute right-3 z-10 flex h-4 w-4 items-center justify-center">
          <AnimatePresence>
            {isSelected ? (
              <motion.span
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="text-ink"
                exit={{ opacity: 0, scale: 0.8, y: 1 }}
                initial={{ opacity: 0, scale: 0.8, y: 1 }}
                transition={CHECK_SPRING}
              >
                <CheckIcon className="h-4 w-4 text-blue" />
              </motion.span>
            ) : null}
          </AnimatePresence>
        </span>
      </motion.div>
    </SelectPrimitive.Item>
  )
}

function SelectSeparator({ className, ...props }: React.ComponentPropsWithoutRef<typeof SelectPrimitive.Separator>) {
  return (
    <SelectPrimitive.Separator
      className={cn("pointer-events-none -mx-1.5 my-1.5 h-px bg-hairline", className)}
      data-slot="select-separator"
      {...props}
    />
  )
}

function SelectScrollUpButton({ className, ...props }: React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollUpButton>) {
  return (
    <SelectPrimitive.ScrollUpButton
      className={cn(
        "top-0 z-10 flex w-full cursor-default items-center justify-center bg-white py-1 text-muted [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      data-slot="select-scroll-up-button"
      {...props}
    >
      <ChevronUpIcon />
    </SelectPrimitive.ScrollUpButton>
  )
}

function SelectScrollDownButton({ className, ...props }: React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollDownButton>) {
  return (
    <SelectPrimitive.ScrollDownButton
      className={cn(
        "bottom-0 z-10 flex w-full cursor-default items-center justify-center bg-white py-1 text-muted [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      data-slot="select-scroll-down-button"
      {...props}
    >
      <ChevronDownIcon />
    </SelectPrimitive.ScrollDownButton>
  )
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
}
