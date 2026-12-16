import { Link } from "react-router-dom";
import { buttonStyles } from "@/components/base/buttons/button";
import { cx } from "@/utils/cx";

// A router link drawn like a BoardUI Button (same variants and sizes), for
// places where a button navigates: the landing page's nav and calls to action.
export function LinkButton({ to, variant = "primary", size = "medium", className, children, ...props }) {
  return (
    <Link
      to={to}
      className={cx(
        // The landing page styles plain links with an unlayered rule, so the
        // button's own text colour is made important.
        "bui-scope no-underline",
        variant === "primary" ? "text-text-white!" : "text-text-primary!",
        buttonStyles.base,
        buttonStyles.size[size],
        buttonStyles.variant[variant],
        className,
      )}
      {...props}
    >
      <span className={buttonStyles.label[size]}>{children}</span>
    </Link>
  );
}
