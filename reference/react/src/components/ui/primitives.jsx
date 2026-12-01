import React from "react";
import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { Menu as BaseMenu } from "@base-ui/react/menu";
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";

export function cn(...values) {
  return values.filter(Boolean).join(" ");
}

// Central Icons is the only interface-icon source for Sprouts. Component names
// stay semantic so the app can change glyphs without leaking file names into UI.
const centralIconPaths = {
  accounts: "buildings.svg",
  agents: "telescope.svg",
  campaigns: "paper-plane.svg",
  calendar: "filters/calendar.svg",
  "checkbox-check": "filters/check.svg",
  "checkbox-indeterminate": "archive-1.svg",
  "chevron-down": "filters/down.svg",
  "chevron-left": "chevron-left.svg",
  "chevron-right": "chevron-right.svg",
  chip: "filters/chip.svg",
  close: "cross-medium.svg",
  coins: "filters/coins.svg",
  columns: "kanban-view-columns.svg",
  company: "filters/company.svg",
  "composer-plus": "plus.svg",
  connectors: "chain-link-1.svg",
  contacts: "group-2.svg",
  "dark-mode": "moon.svg",
  "deep-intel": "telescope.svg",
  download: "filters/arrow.svg",
  expand: "sidebar-left-arrow.svg",
  external: "square-arrow-top-right.svg",
  email: "filters/email.svg",
  filter: "filter-1-sort.svg",
  "global-search": "magnifying-glass.svg",
  globe: "globe.svg",
  hash: "filters/hash.svg",
  "icp-fit": "filters/target.svg",
  industry: "suitcase-work.svg",
  linkedin: "../technology-logos/linkedin.svg",
  lock: "lock.svg",
  location: "filters/location.svg",
  microphone: "microphone.svg",
  minus: "trend-neutral-minus.svg",
  money: "filters/money.svg",
  notifications: "bell.svg",
  opportunities: "suitcase-work.svg",
  "panel-left": "sidebar-left-arrow.svg",
  "panel-right": "chevron-right.svg",
  personalization: "focus-square.svg",
  plus: "plus.svg",
  priority: "filters/arrow.svg",
  prospects: "filters/people.svg",
  branch: "branch.svg",
  person: "filters/person.svg",
  "row-plus": "plus.svg",
  search: "magnifying-glass.svg",
  send: "paper-plane.svg",
  stop: "archive-1.svg",
  retry: "arrow.svg",
  settings: "settings-gear-1.svg",
  signals: "electrocardiogram-pulse.svg",
  sort: "filter-descending-sort.svg",
  sources: "archive-1.svg",
  tag: "filters/tag.svg",
  time: "filters/clock.svg",
  unlock: "unlock.svg",
  trend: "trending-3.svg",
  "trend-heating": "trend-heating-fire.svg",
  "trend-neutral": "trend-neutral-minus.svg",
  "trend-cooling": "trend-cooling-snowflake.svg",
  actions: "dot-grid-1x3-horizontal.svg",
  work: "filters/work.svg",
  "website-visitors": "globe.svg",
};

export function Icon({ name, size = 18, className = "", alt = "" }) {
  const path = centralIconPaths[name] || centralIconPaths.focus || "focus-square.svg";
  return <img className={cn("ui-icon", className)} src={`assets/central-icons/${path}`} width={size} height={size} alt={alt} />;
}

export function Button({ variant = "outline", size = "md", className, children, ...props }) {
  return <button className={cn("ui-button", `ui-button-${variant}`, `ui-button-${size}`, className)} {...props}>{children}</button>;
}

export function Badge({ tone = "neutral", children, className }) {
  return <span className={cn("ui-badge", `ui-badge-${tone}`, className)}>{children}</span>;
}

export function Checkbox({ checked, onCheckedChange, label, className, ...props }) {
  return (
    <BaseCheckbox.Root
      className={cn("ui-checkbox", className)}
      checked={checked}
      onCheckedChange={onCheckedChange}
      aria-label={label}
      {...props}
    >
      <BaseCheckbox.Indicator className="ui-checkbox-indicator">
        <Icon name="checkbox-check" size={13} />
      </BaseCheckbox.Indicator>
    </BaseCheckbox.Root>
  );
}

export function Tooltip({ label, children, side = "right" }) {
  return (
    <BaseTooltip.Root>
      <BaseTooltip.Trigger render={children} />
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner side={side} sideOffset={10}>
          <BaseTooltip.Popup className="ui-tooltip">{label}</BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}

export const TooltipProvider = BaseTooltip.Provider;

export function Dropdown({ trigger, label, children, align = "start" }) {
  return (
    <BaseMenu.Root>
      <BaseMenu.Trigger render={trigger} />
      <BaseMenu.Portal>
        <BaseMenu.Positioner sideOffset={7} align={align} className="ui-menu-positioner">
          <BaseMenu.Popup className="ui-menu">
            {label && <div className="ui-menu-label">{label}</div>}
            {children}
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  );
}

export function DropdownItem({ children, inset = false, ...props }) {
  return <BaseMenu.Item className={cn("ui-menu-item", inset && "is-inset")} {...props}>{children}</BaseMenu.Item>;
}

export const DropdownSeparator = (props) => <BaseMenu.Separator className="ui-menu-separator" {...props} />;

export function Dialog({ open, onOpenChange, title, description, children, footer, className = "" }) {
  return (
    <BaseDialog.Root open={open} onOpenChange={onOpenChange}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className="ui-dialog-backdrop" />
        <BaseDialog.Viewport className="ui-dialog-viewport">
          <BaseDialog.Popup className={cn("ui-dialog", className)}>
            <header className="ui-dialog-header">
              <div>
                <BaseDialog.Title className="ui-dialog-title">{title}</BaseDialog.Title>
                {description && <BaseDialog.Description className="ui-dialog-description">{description}</BaseDialog.Description>}
              </div>
              <BaseDialog.Close className="ui-icon-button" aria-label="Close dialog"><Icon name="close" /></BaseDialog.Close>
            </header>
            <div className="ui-dialog-body">{children}</div>
            {footer && <footer className="ui-dialog-footer">{footer}</footer>}
          </BaseDialog.Popup>
        </BaseDialog.Viewport>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}

export function Sheet({ open, onOpenChange, title, description, children, footer, wide = false, className = "" }) {
  return (
    <BaseDialog.Root open={open} onOpenChange={onOpenChange}>
      <BaseDialog.Portal>
        <BaseDialog.Viewport className="ui-sheet-viewport">
          <BaseDialog.Popup className={cn("ui-sheet", wide && "is-wide", className)}>
            <header className="ui-sheet-header">
              <div>
                <BaseDialog.Title className="ui-dialog-title">{title}</BaseDialog.Title>
                {description && <BaseDialog.Description className="ui-dialog-description">{description}</BaseDialog.Description>}
              </div>
              <BaseDialog.Close className="ui-icon-button" aria-label="Close panel"><Icon name="close" /></BaseDialog.Close>
            </header>
            <div className="ui-sheet-body">{children}</div>
            {footer && <footer className="ui-sheet-footer">{footer}</footer>}
          </BaseDialog.Popup>
        </BaseDialog.Viewport>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}

export function Tabs({ items, value, onChange, ariaLabel }) {
  return (
    <div className="ui-tabs" role="tablist" aria-label={ariaLabel}>
      {items.map((item) => (
        <button
          className={cn("ui-tab", value === item.value && "is-active")}
          key={item.value}
          role="tab"
          aria-selected={value === item.value}
          onClick={() => onChange(item.value)}
        >
          {item.icon && <Icon name={item.icon} size={17} />}
          <span>{item.label}</span>
          {item.count !== undefined && <Badge tone={value === item.value ? "accent" : "neutral"}>{item.count}</Badge>}
        </button>
      ))}
    </div>
  );
}

export function Input({ icon = "search", className, trailing, ...props }) {
  return (
    <label className={cn("ui-input", className)}>
      {icon && <Icon name={icon} size={17} />}
      <input {...props} />
      {trailing}
    </label>
  );
}

export function Separator({ className = "" }) {
  return <div className={cn("ui-separator", className)} role="separator" />;
}

export function Skeleton({ className = "" }) {
  return <span className={cn("ui-skeleton", className)} aria-hidden="true" />;
}
