import { Button as BoardButton } from "@/components/base/buttons/button";

// The app's older Button API (variant primary/secondary/danger/safe, size
// sm/md/lg), now drawn by BoardUI's Button so every screen that still uses it
// shares the new look, sizes and focus ring. New code uses BoardUI's Button
// directly.
const VARIANT = { primary: "primary", secondary: "secondary", danger: "danger", safe: "secondary" };
const SIZE = { sm: "small", md: "medium", lg: "medium" };

export function Button({ variant = "primary", size = "md", className = "", children, ...props }) {
  return (
    <BoardButton
      type="button"
      variant={VARIANT[variant] ?? "primary"}
      size={SIZE[size] ?? "medium"}
      className={`bui-scope ${className}`.trim()}
      {...props}
    >
      {children}
    </BoardButton>
  );
}
