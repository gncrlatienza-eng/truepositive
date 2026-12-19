import { cx } from "@/utils/cx";

// A native date input in BoardUI's field styling. BoardUI's Input doesn't
// pass `min`/`max` through, and the Reports page needs both (no future dates,
// "to" not before "from"), so the browser's own picker is used.
export function DateField({ label, className, ...props }) {
  return (
    <label className={cx("flex flex-col gap-1 text-body-medium text-text-secondary", className)}>
      {label}
      <input
        type="date"
        className="h-9 rounded-2lg border border-border-button-default bg-background-primary-default px-2.5 text-body-medium text-text-primary shadow-xs outline-none [color-scheme:dark] hover:border-border-button-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-offset-2"
        {...props}
      />
    </label>
  );
}
