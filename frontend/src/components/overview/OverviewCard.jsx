import { cx } from "@/utils/cx";

// Card shell for the Overview (UI overhaul, phase 2): BoardUI surface and
// border tokens, a headline-size title, an optional muted note beside it
// ("Last data 15m ago" while agents are offline), and an optional action.
export function OverviewCard({ title, note, action, className, bodyClassName, children, ...rest }) {
  return (
    <section
      className={cx(
        "flex min-w-0 flex-col rounded-2xl border border-border-table bg-background-secondary-default",
        className,
      )}
      {...rest}
    >
      {(title || action || note) && (
        <header className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
          <div className="flex min-w-0 items-baseline gap-3">
            {title && <h2 className="text-headline-medium text-text-primary">{title}</h2>}
            {note && <span className="truncate text-body-2-regular text-text-tertiary">{note}</span>}
          </div>
          {action}
        </header>
      )}
      <div className={cx("min-w-0 flex-1", bodyClassName)}>{children}</div>
    </section>
  );
}

// Severity uses one colour each; alert status deliberately avoids those
// colours so "open" no longer reads as a Medium severity.
export const SEVERITY_CHIP = { critical: "rose", high: "orange", medium: "yellow", ok: "lime" };
export const STATUS_CHIP = { open: "neutral", ack: "cyan", escalated: "orange", resolved: "lime" };

// Chart / table switch for a chart card's header, so every value can be
// read without hovering (the dataviz table-view requirement).
export function ViewToggle({ asTable, onChange }) {
  return (
    <button
      type="button"
      aria-pressed={asTable}
      onClick={() => onChange(!asTable)}
      className="cursor-pointer rounded-md border border-border-table bg-transparent px-2 py-0.5 text-body-2-medium text-text-secondary outline-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
    >
      {asTable ? "View as chart" : "View as table"}
    </button>
  );
}

// Plain-text link-style action for a card header ("Details").
export function CardAction({ onPress, children }) {
  return (
    <button
      type="button"
      onClick={onPress}
      className="inline-flex min-h-6 cursor-pointer items-center rounded-md border-0 bg-transparent px-1.5 py-0.5 text-body-medium text-accent-400 max-sm:min-h-8 outline-none hover:text-accent-300 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
    >
      {children}
    </button>
  );
}
