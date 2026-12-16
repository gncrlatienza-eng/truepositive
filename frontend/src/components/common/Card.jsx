import { cx } from "@/utils/cx";

// Card chrome: BoardUI surface and border tokens, an optional title and
// action. New code uses OverviewCard (components/overview) directly.
export function Card({ title, action, children, className = "", style, bodyStyle }) {
  return (
    <section
      className={cx(
        "bui-scope min-w-0 overflow-hidden rounded-2xl border border-border-table bg-background-secondary-default",
        className,
      )}
      style={style}
    >
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-border-table px-5 py-3">
          {title && <h3 className="m-0 text-headline-medium text-text-primary">{title}</h3>}
          {action}
        </header>
      )}
      <div style={bodyStyle}>{children}</div>
    </section>
  );
}
