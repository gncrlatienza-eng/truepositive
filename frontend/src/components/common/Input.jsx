import { cx } from "@/utils/cx";

// The older form-field family (label, text input, native select, checkbox)
// in BoardUI's field styling. Native elements stay so existing handlers and
// <option> children keep working; new code uses BoardUI's Input and Select.
export const FIELD =
  "bui-scope h-9 w-full box-border rounded-2lg border border-border-button-default bg-background-primary-default px-2.5 text-body-medium text-text-primary shadow-xs outline-none [color-scheme:dark] placeholder:text-text-placeholder hover:border-border-button-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring disabled:cursor-not-allowed disabled:opacity-60";

export function FieldLabel({ label, hint, error, children }) {
  return (
    <label className="bui-scope mb-3 block">
      {label && <div className="mb-1 text-body-medium text-text-secondary">{label}</div>}
      {children}
      {hint && !error && <div className="mt-1 text-body-2-regular text-text-tertiary">{hint}</div>}
      {error && <div className="mt-1 text-body-2-regular text-status-rose-text">{error}</div>}
    </label>
  );
}

export function TextInput({ className = "", style, ...props }) {
  return <input {...props} className={cx(FIELD, className)} style={style} />;
}

export function Select({ children, className = "", style, ...props }) {
  return (
    <select {...props} className={cx(FIELD, "cursor-pointer", className)} style={style}>
      {children}
    </select>
  );
}

export function Checkbox({ label, className = "", style, ...props }) {
  return (
    <label className="bui-scope inline-flex cursor-pointer items-center gap-2 text-body-regular text-text-primary">
      <input
        type="checkbox"
        {...props}
        className={cx("size-4 cursor-pointer accent-accent-400", className)}
        style={style}
      />
      {label}
    </label>
  );
}
