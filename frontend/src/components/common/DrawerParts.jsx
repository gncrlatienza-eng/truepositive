import { ChevronRight } from "lucide-react";
import { CopyButton } from "./CopyButton";

// Shared by the alert and log windows (BoardUI drawers). A collapsed
// section keeps secondary facts one click away; the chevron shows that it
// opens and turns when it does.
export function Section({ title, count, defaultOpen = false, onToggle, children }) {
  return (
    <details
      className="group border-t border-border-table py-3"
      open={defaultOpen || undefined}
      onToggle={(e) => onToggle?.(e.currentTarget.open)}
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-md text-body-medium text-text-secondary outline-none marker:hidden hover:text-text-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring [&::-webkit-details-marker]:hidden">
        <ChevronRight
          size={16}
          strokeWidth={1.6}
          aria-hidden="true"
          className="shrink-0 transition-transform duration-150 group-open:rotate-90 motion-reduce:transition-none"
        />
        {title}
        {count > 0 && <span className="text-body-2-regular text-text-tertiary">{count}</span>}
      </summary>
      <div className="pt-3">{children}</div>
    </details>
  );
}

// A bordered block of text with a copy button in the corner.
export function TextBlock({ children, copyValue, copyLabel, mono }) {
  return (
    <div className="relative rounded-xl border border-border-table bg-background-primary-default p-3 pr-10">
      <div
        className={mono ? "font-mono text-body-2-regular whitespace-pre-wrap" : "text-body-regular whitespace-pre-wrap"}
      >
        {children}
      </div>
      <div className="absolute top-2 right-2">
        <CopyButton value={copyValue} label={copyLabel} />
      </div>
    </div>
  );
}
