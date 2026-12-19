import { theme } from "../../styles/theme";
import { Button as BoardButton } from "@/components/base/buttons/button";
import { cx } from "@/utils/cx";
import { FIELD } from "../common/Input";

export function Field({ label, hint, error, children }) {
  return (
    <label className="bui-scope mb-4 block">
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

// Callers used to restyle these with inline padding/colour; BoardUI's Button
// owns the look now, so only layout keys (width, margins, alignment) pass
// through. A caller that asked for compact padding gets the small size, a
// red label gets the danger text colour, and anything else is full width,
// as before.
const LAYOUT_KEYS = [
  "width",
  "flex",
  "alignSelf",
  "justifySelf",
  "margin",
  "marginTop",
  "marginBottom",
  "marginLeft",
  "marginRight",
];

function buttonProps(style = {}) {
  const layout = Object.fromEntries(Object.entries(style).filter(([k]) => LAYOUT_KEYS.includes(k)));
  const compact = "padding" in style || (typeof style.fontSize === "number" && style.fontSize <= 13);
  const danger = style.color === theme.color.severity.critical;
  return {
    size: compact ? "small" : "medium",
    style: layout,
    className: cx("bui-scope", layout.width === undefined && "w-full", danger && "text-status-rose-text"),
  };
}

export function PrimaryButton({ children, className = "", style, ...props }) {
  const b = buttonProps(style);
  return (
    <BoardButton variant="primary" {...props} size={b.size} style={b.style} className={cx(b.className, className)}>
      {children}
    </BoardButton>
  );
}

export function OutlineButton({ children, className = "", style, ...props }) {
  const b = buttonProps(style);
  return (
    <BoardButton variant="secondary" {...props} size={b.size} style={b.style} className={cx(b.className, className)}>
      {children}
    </BoardButton>
  );
}

export function ErrorBanner({ children }) {
  if (!children) return null;
  return (
    <div
      role="alert"
      className="mb-4 rounded-xl border border-status-rose-text/40 bg-status-rose-background px-3 py-2.5 text-body-regular text-status-rose-text"
    >
      {children}
    </div>
  );
}
