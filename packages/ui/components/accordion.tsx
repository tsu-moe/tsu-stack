"use client";

import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";
import * as React from "react";

export type AccordionVariant =
  | "default"
  | "split"
  | "outline"
  | "inset"
  | "nested"
  | "isolated-bordered"
  | "isolated-filled"
  | "isolated-filled-bordered";

export type AccordionProps = Omit<React.ComponentProps<"div">, "defaultValue"> & {
  variant?: AccordionVariant;
  multiple?: boolean;
  disabled?: boolean;
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
};

const accordionStyles = `
@media (prefers-reduced-motion: no-preference) {
  @supports (interpolate-size: allow-keywords) and selector(details::details-content) {
    details[data-slot="accordion-item"]::details-content {
      block-size: 0;
      overflow: clip;
      opacity: 0;
      interpolate-size: allow-keywords;
      transition:
        block-size var(--accordion-duration, 250ms) var(--accordion-easing, cubic-bezier(0.16, 1, 0.3, 1)),
        opacity var(--accordion-duration, 250ms) var(--accordion-easing, cubic-bezier(0.16, 1, 0.3, 1)),
        content-visibility var(--accordion-duration, 250ms) allow-discrete;
    }

    details[data-slot="accordion-item"][open]::details-content {
      block-size: auto;
      opacity: 1;
    }
  }
}
`;

const AccordionContext = React.createContext<{
  variant: AccordionVariant;
  name?: string;
  disabled: boolean;
  openValues: readonly string[];
  controlled: boolean;
  onValueChange?: AccordionProps["onValueChange"];
}>({ variant: "default", disabled: false, openValues: [], controlled: false });

const AccordionItemContext = React.createContext({ value: "", disabled: false });

function Accordion({
  className,
  multiple = false,
  variant = "default",
  disabled = false,
  value,
  defaultValue,
  onValueChange,
  ...props
}: AccordionProps) {
  const id = React.useId();
  const [initialValue] = React.useState(defaultValue ?? []);
  const contextValue = React.useMemo(() => {
    return {
      variant,
      name: multiple ? undefined : id,
      disabled,
      openValues: value ?? initialValue,
      controlled: value !== undefined,
      onValueChange
    };
  }, [variant, multiple, id, disabled, value, initialValue, onValueChange]);

  return (
    <AccordionContext.Provider value={contextValue}>
      <style href="tsu-stack-accordion" precedence="components">
        {accordionStyles}
      </style>
      <div
        data-slot="accordion"
        data-variant={variant}
        className={cn(
          "group/accordion flex w-full flex-col",
          variant === "split" && "space-y-2",
          variant === "outline" && "overflow-hidden rounded-lg border border-border bg-muted/55",
          (variant === "inset" || variant === "nested") &&
            "rounded-xl border border-border bg-muted/55 p-1 dark:bg-muted/55",
          className
        )}
        {...props}
      />
    </AccordionContext.Provider>
  );
}

export type AccordionItemProps = Omit<React.ComponentProps<"details">, "name" | "open"> & {
  value?: string;
  disabled?: boolean;
};

function AccordionItem({ className, value, disabled = false, ...props }: AccordionItemProps) {
  const id = React.useId();
  const itemValue = value ?? id;
  const accordion = React.useContext(AccordionContext);
  const { variant, name, openValues, disabled: accordionDisabled } = accordion;
  const open = name ? openValues[0] === itemValue : openValues.includes(itemValue);
  const contextValue = React.useMemo(() => {
    return { value: itemValue, disabled: disabled || accordionDisabled };
  }, [itemValue, disabled, accordionDisabled]);

  return (
    <AccordionItemContext.Provider value={contextValue}>
      <details
        data-slot="accordion-item"
        data-value={itemValue}
        name={name}
        open={open}
        // The browser may update `open` before React hydrates.
        suppressHydrationWarning
        className={cn(
          "motion-safe:transition-[margin,border-radius,border] motion-safe:duration-250 motion-safe:ease-[cubic-bezier(0.16,1,0.3,1)]",
          variant === "default" && "border-b border-border last:border-b-0",
          variant === "split" && "overflow-hidden rounded-lg border border-border bg-card",
          variant === "outline" && "border-b border-border last:border-b-0",
          (variant === "inset" || variant === "nested") && "mt-0.5 first:mt-0",
          variant === "isolated-bordered" &&
            "relative overflow-hidden border border-border bg-card not-first:not-open:not-[[open]+&]:-mt-px first:rounded-t-lg last:rounded-b-lg open:mt-2 open:mb-2 open:rounded-lg open:first:mt-0 open:last:mb-0 [&:has(+_[open])]:rounded-b-lg [[open]+&]:rounded-t-lg",
          variant === "isolated-filled" &&
            "overflow-hidden bg-muted/55 first:rounded-t-lg last:rounded-b-lg open:my-2 open:rounded-lg open:first:mt-0 open:last:mb-0 [&:has(+_[open])]:rounded-b-lg [[open]+&]:rounded-t-lg",
          variant === "isolated-filled-bordered" &&
            "overflow-hidden bg-muted/55 not-last:border-b not-last:border-border first:rounded-t-lg last:rounded-b-lg open:my-2 open:rounded-lg open:border-transparent open:first:mt-0 open:last:mb-0 [&:has(+_[open])]:rounded-b-lg [&:has(+_[open])]:border-transparent [[open]+&]:rounded-t-lg",
          className
        )}
        {...props}
      />
    </AccordionItemContext.Provider>
  );
}

export type AccordionHeaderProps = React.ComponentProps<"span">;

function AccordionHeader({ className, ...props }: AccordionHeaderProps) {
  return <span data-slot="accordion-header" className={cn("contents", className)} {...props} />;
}

export type AccordionTriggerProps = React.ComponentProps<"summary"> & {
  disabled?: boolean;
  showIndicator?: boolean;
  indicatorType?: "chevron" | "plus";
  indicatorPosition?: "start" | "end";
  icon?: React.ReactNode;
  subtitle?: React.ReactNode;
};

const triggerVariantClasses: Partial<Record<AccordionVariant, string>> = {
  default: "px-0",
  split: "rounded-t-lg",
  nested: "rounded-lg px-3.5 py-2.5 hover:bg-card/55 dark:hover:bg-muted/35",
  inset: "rounded-lg px-3.5 py-2.5 hover:bg-card/55 dark:hover:bg-muted/35"
};

const triggerIndicators = {
  chevron: {
    Icon: ChevronDownIcon,
    rotationClass: "[details[open]>&_[data-slot=accordion-indicator]]:rotate-180"
  },
  plus: {
    Icon: PlusIcon,
    rotationClass: "[details[open]>&_[data-slot=accordion-indicator]]:rotate-90"
  }
};

function getToggledValues(expanded: readonly string[], itemValue: string, single: boolean): string[] {
  if (expanded.includes(itemValue)) return expanded.filter((value) => value !== itemValue);
  return single ? [itemValue] : [...expanded, itemValue];
}

function AccordionTriggerContent({
  children,
  hasStartIndicator,
  icon,
  indicator,
  subtitle
}: Pick<AccordionTriggerProps, "children" | "icon" | "subtitle"> & {
  hasStartIndicator: boolean;
  indicator: React.ReactNode;
}) {
  return (
    <AccordionHeader>
      {hasStartIndicator && indicator}
      {icon && !hasStartIndicator && (
        <span className="shrink-0 text-muted-foreground" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span>{children}</span>
        {subtitle && <span className="text-sm font-normal text-muted-foreground no-underline">{subtitle}</span>}
      </span>
      {!hasStartIndicator && indicator}
    </AccordionHeader>
  );
}

function AccordionTrigger({
  children,
  className,
  disabled = false,
  showIndicator = true,
  indicatorType = "plus",
  indicatorPosition = "end",
  icon,
  subtitle,
  onClick,
  ...props
}: AccordionTriggerProps) {
  const { variant, name, openValues, controlled, onValueChange } = React.useContext(AccordionContext);
  const item = React.useContext(AccordionItemContext);
  const isDisabled = disabled || item.disabled;
  const hasStartIndicator = showIndicator && indicatorPosition === "start";
  const { Icon, rotationClass } = triggerIndicators[indicatorType];
  const indicator = showIndicator && (
    <span className="shrink-0 text-muted-foreground" aria-hidden="true">
      <Icon
        data-slot="accordion-indicator"
        className="size-4 shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-[cubic-bezier(0.16,1,0.3,1)]"
      />
    </span>
  );

  function handleClick(event: React.MouseEvent<HTMLElement>) {
    if (isDisabled) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
    if (event.defaultPrevented) return;
    if (controlled) event.preventDefault();
    if (!onValueChange) return;

    const expanded = controlled
      ? openValues
      : Array.from(
          event.currentTarget.closest('[data-slot="accordion"]')?.querySelectorAll(":scope > details[open]") ?? [],
          (element) => element.getAttribute("data-value") ?? ""
        );
    onValueChange(getToggledValues(expanded, item.value, Boolean(name)));
  }

  return (
    <summary
      data-slot="accordion-trigger"
      data-has-icon={hasStartIndicator ? "true" : undefined}
      className={cn(
        "not-prose group/trigger flex w-full cursor-pointer list-none items-center justify-between gap-3 p-3.5 text-left text-sm font-medium outline-none aria-disabled:pointer-events-none aria-disabled:opacity-60 [&::-webkit-details-marker]:hidden",
        triggerVariantClasses[variant],
        rotationClass,
        className
      )}
      {...props}
      aria-disabled={isDisabled ? true : undefined}
      tabIndex={isDisabled ? -1 : props.tabIndex}
      onClick={controlled || onValueChange || isDisabled || onClick ? handleClick : undefined}
    >
      <AccordionTriggerContent
        hasStartIndicator={hasStartIndicator}
        icon={icon}
        indicator={indicator}
        subtitle={subtitle}
      >
        {children}
      </AccordionTriggerContent>
    </summary>
  );
}

export type AccordionContentProps = React.ComponentProps<"div">;

function AccordionContent({ children, className, ...props }: AccordionContentProps) {
  const { variant } = React.useContext(AccordionContext);
  return (
    <div data-slot="accordion-content" className="overflow-hidden text-sm" {...props}>
      <div
        className={cn(
          "p-3.5 text-muted-foreground",
          variant === "default" && "px-0",
          variant !== "nested" && variant !== "inset" && "pt-0",
          (variant === "nested" || variant === "inset") &&
            "mx-px my-1 rounded-lg bg-card p-4 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_1px_-0.5px_rgb(0_0_0/0.06),0_3px_3px_-1.5px_rgb(0_0_0/0.05)] dark:bg-muted/55 dark:shadow-[0_0_0_1px_rgb(0_0_0/0.12),0_1px_1px_-0.5px_rgb(0_0_0/0.18),0_3px_3px_-1.5px_rgb(0_0_0/0.16),inset_0_1px_0_0_rgb(255_255_255/0.02),inset_0_0_0_1px_rgb(255_255_255/0.02)] [[data-slot=accordion-item]:last-child_&]:mb-0",
          "[[data-slot=accordion-item]:has([data-has-icon])_&]:pl-[calc(1rem+0.75rem)]",
          className
        )}
      >
        {children}
      </div>
    </div>
  );
}

function PlusIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M2.75 12C2.75 11.3096 3.30964 10.75 4 10.75H20C20.6904 10.75 21.25 11.3096 21.25 12C21.25 12.6904 20.6904 13.25 20 13.25H4C3.30964 13.25 2.75 12.6904 2.75 12Z"
        fill="currentColor"
        className="motion-safe:transition-opacity motion-safe:duration-200 motion-safe:ease-[cubic-bezier(0.16,1,0.3,1)] [details[open]>summary_&]:opacity-0"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2.75C12.6904 2.75 13.25 3.30964 13.25 4V20C13.25 20.6904 12.6904 21.25 12 21.25C11.3096 21.25 10.75 20.6904 10.75 20V4C10.75 3.30964 11.3096 2.75 12 2.75Z"
        fill="currentColor"
      />
    </svg>
  );
}

export { Accordion, AccordionContent, AccordionHeader, AccordionItem, AccordionTrigger };
