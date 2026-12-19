import { Link } from "react-router-dom";
import { buttonStyles } from "@/components/base/buttons/button";
import { cx } from "@/utils/cx";

// A router link drawn like a BoardUI Button (same variants and sizes), for
// places where a button navigates: the landing page's nav and calls to action.
// `size="large"` is the landing page's call-to-action size (44px); `glow` adds
// a soft accent halo for the one primary action on a page.
export function LinkButton({ to, variant = "primary", size = "medium", glow = false, className, children, ...props }) {
  const large = size === "large";
  const base = large ? "medium" : size;
  return (
    <Link
      to={to}
      className={cx(
        // The landing page styles plain links with an unlayered rule, so the
        // button's own text colour is made important.
        "bui-scope no-underline",
        variant === "primary" ? "text-text-white!" : "text-text-primary!",
        buttonStyles.base,
        buttonStyles.size[base],
        large && "h-11 text-[15px]",
        glow && "shadow-[0_0_32px_rgb(0_212_255/0.28)]",
        buttonStyles.variant[variant],
        className,
      )}
      {...props}
    >
      <span className={buttonStyles.label[base]}>{children}</span>
    </Link>
  );
}
