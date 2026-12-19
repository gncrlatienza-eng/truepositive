import { useState } from "react";
import { Check, Copy } from "lucide-react";

// Small icon button that copies a value to the clipboard (a log line, a raw
// payload, an indicator) and confirms with a check.
export function CopyButton({ value, label = "Copy" }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy(e) {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // The Clipboard API can be unavailable (insecure context, permission
      // denied): do nothing rather than throw in the UI.
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? "Copied" : label}
      title={label}
      className="bui-scope inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-text-secondary outline-none hover:bg-background-secondary-hover hover:text-text-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
    >
      {copied ? (
        <Check size={16} strokeWidth={1.8} className="text-status-lime-text" aria-hidden="true" />
      ) : (
        <Copy size={16} strokeWidth={1.6} aria-hidden="true" />
      )}
    </button>
  );
}
