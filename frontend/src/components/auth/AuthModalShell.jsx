import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { cx } from "@/utils/cx";

// Login, sign-up (step 1) and the demo loader render inside this: the page's
// near-black background with a faint glow, the wordmark, and one centered
// card. It used to sit over a blurred second copy of the landing page; that
// ran the whole landing simulation behind a form, so it is a plain surface now.
export default function AuthModalShell({ children, wide = false }) {
  return (
    <div className="bui-scope relative flex min-h-screen flex-col bg-background-full text-text-primary">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(60%_100%_at_50%_0%,rgb(0_212_255/0.10),transparent)]"
      />
      <header className="relative flex items-center justify-between px-4 py-4 sm:px-8">
        <Link to="/" className="text-title-3-medium text-text-primary no-underline">
          True<span className="text-accent-400">Positive</span>
        </Link>
        <Link
          to="/"
          className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-body-medium text-text-secondary no-underline hover:text-text-primary"
        >
          <ArrowLeft size={16} strokeWidth={1.6} aria-hidden="true" />
          Back to site
        </Link>
      </header>

      <main className="relative flex flex-1 items-start justify-center px-4 pt-4 pb-12 sm:items-center sm:pt-0">
        <div
          className={cx(
            "w-full rounded-2xl border border-border-table bg-background-secondary-default p-6 shadow-xl sm:p-8",
            wide ? "max-w-2xl" : "max-w-md",
          )}
        >
          {children}
        </div>
      </main>
    </div>
  );
}
