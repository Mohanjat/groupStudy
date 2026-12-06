"use client"

import * as React from "react"
import * as SelectPrimitive from "@radix-ui/react-select"
import { Check, ChevronDown, ChevronUp } from "lucide-react"

import { cn } from "@/lib/utils"
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { useIsMobile } from "@/hooks/use-mobile"

const SelectContext = React.createContext(null)

const SelectGroup = SelectPrimitive.Group

const SelectTrigger = React.forwardRef(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Trigger
    ref={ref}
    className={cn(
      "flex h-9 w-full items-center justify-between whitespace-nowrap rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background data-[placeholder]:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1",
      className
    )}
    {...props}>
    {children}
    <SelectPrimitive.Icon asChild>
      <ChevronDown className="h-4 w-4 opacity-50" />
    </SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
))
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName

const SelectScrollUpButton = React.forwardRef(({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollUpButton
    ref={ref}
    className={cn("flex cursor-default items-center justify-center py-1", className)}
    {...props}>
    <ChevronUp className="h-4 w-4" />
  </SelectPrimitive.ScrollUpButton>
))
SelectScrollUpButton.displayName = SelectPrimitive.ScrollUpButton.displayName

const SelectScrollDownButton = React.forwardRef(({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollDownButton
    ref={ref}
    className={cn("flex cursor-default items-center justify-center py-1", className)}
    {...props}>
    <ChevronDown className="h-4 w-4" />
  </SelectPrimitive.ScrollDownButton>
))
SelectScrollDownButton.displayName =
  SelectPrimitive.ScrollDownButton.displayName

const SelectItem = React.forwardRef(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Item
    ref={ref}
    className={cn(
      "relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    )}
    {...props}>
    <span className="absolute right-2 flex h-3.5 w-3.5 items-center justify-center">
      <SelectPrimitive.ItemIndicator>
        <Check className="h-4 w-4" />
      </SelectPrimitive.ItemIndicator>
    </span>
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
))
SelectItem.displayName = SelectPrimitive.Item.displayName

// Reads the SelectItem options out of the JSX tree so the mobile sheet can list them.
function collectOptions(node, acc = []) {
  React.Children.forEach(node, (child) => {
    if (!React.isValidElement(child)) return
    if (child.type === SelectItem) {
      acc.push({ value: child.props.value, label: child.props.children })
      return
    }
    if (child.props && child.props.children) collectOptions(child.props.children, acc)
  })
  return acc
}

// Root keeps the same API; it only mirrors open/value so the mobile sheet can drive them.
function Select({ value, onValueChange, open, onOpenChange, children, ...props }) {
  const isMobile = useIsMobile()
  const [innerValue, setInnerValue] = React.useState(value)
  const [innerOpen, setInnerOpen] = React.useState(false)

  const currentValue = value !== undefined ? value : innerValue
  const currentOpen = open !== undefined ? open : innerOpen

  const changeValue = React.useCallback(
    (next) => {
      if (value === undefined) setInnerValue(next)
      onValueChange?.(next)
    },
    [value, onValueChange]
  )

  const changeOpen = React.useCallback(
    (next) => {
      if (open === undefined) setInnerOpen(next)
      onOpenChange?.(next)
    },
    [open, onOpenChange]
  )

  const options = React.useMemo(() => collectOptions(children), [children])

  const contextValue = React.useMemo(
    () => ({ isMobile, open: currentOpen, value: currentValue, changeValue, changeOpen, options }),
    [isMobile, currentOpen, currentValue, changeValue, changeOpen, options]
  )

  return (
    <SelectContext.Provider value={contextValue}>
      <SelectPrimitive.Root
        {...props}
        value={currentValue}
        onValueChange={changeValue}
        open={currentOpen}
        onOpenChange={changeOpen}>
        {children}
      </SelectPrimitive.Root>
    </SelectContext.Provider>
  )
}

// On mobile the trigger label comes from the collected options, since no Radix items mount.
const SelectValue = React.forwardRef(({ placeholder, ...props }, ref) => {
  const context = React.useContext(SelectContext)
  if (context?.isMobile) {
    const selected = context.options.find((option) => option.value === context.value)
    return <span ref={ref}>{selected ? selected.label : placeholder ?? null}</span>
  }
  return <SelectPrimitive.Value ref={ref} placeholder={placeholder} {...props} />
})
SelectValue.displayName = "SelectValue"

const SelectContent = React.forwardRef(({ className, children, position = "popper", ...props }, ref) => {
  const context = React.useContext(SelectContext)

  if (context?.isMobile) {
    return (
      <Drawer open={context.open} onOpenChange={context.changeOpen} shouldScaleBackground={false}>
        <DrawerContent className="pointer-events-auto rounded-t-2xl">
          <DrawerHeader className="pb-1 pt-1 text-left">
            <DrawerTitle className="text-sm font-semibold text-foreground">Choose an option</DrawerTitle>
          </DrawerHeader>
          <div className="max-h-[60vh] overflow-y-auto px-2 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] scroll-contain">
            {context.options.map((option) => {
              const selected = option.value === context.value
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    context.changeValue(option.value)
                    context.changeOpen(false)
                  }}
                  className={cn(
                    "flex min-h-[44px] w-full items-center justify-between gap-3 rounded-md px-3 py-2.5 text-left text-sm",
                    selected ? "bg-primary/10 font-semibold text-primary" : "text-foreground hover:bg-secondary"
                  )}>
                  <span className="min-w-0 truncate">{option.label}</span>
                  <Check className={cn("h-4 w-4 shrink-0", selected ? "opacity-100" : "opacity-0")} />
                </button>
              )
            })}
          </div>
        </DrawerContent>
      </Drawer>
    )
  }

  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        ref={ref}
        className={cn(
          "relative z-50 max-h-96 min-w-[8rem] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
          position === "popper" &&
            "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
          className
        )}
        position={position}
        {...props}>
        <SelectScrollUpButton />
        <SelectPrimitive.Viewport
          className={cn("p-1", position === "popper" &&
            "h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]")}>
          {children}
        </SelectPrimitive.Viewport>
        <SelectScrollDownButton />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  )
})
SelectContent.displayName = SelectPrimitive.Content.displayName

const SelectLabel = React.forwardRef(({ className, ...props }, ref) => (
  <SelectPrimitive.Label
    ref={ref}
    className={cn("px-2 py-1.5 text-sm font-semibold", className)}
    {...props} />
))
SelectLabel.displayName = SelectPrimitive.Label.displayName

const SelectSeparator = React.forwardRef(({ className, ...props }, ref) => (
  <SelectPrimitive.Separator
    ref={ref}
    className={cn("-mx-1 my-1 h-px bg-muted", className)}
    {...props} />
))
SelectSeparator.displayName = SelectPrimitive.Separator.displayName

export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectLabel,
  SelectItem,
  SelectSeparator,
  SelectScrollUpButton,
  SelectScrollDownButton,
}