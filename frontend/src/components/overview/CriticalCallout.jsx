import { useEffect, useState } from "react";
import { CircleAlert, ChevronRight } from "lucide-react";
import { getCriticalPanel } from "../../api/dashboard";
import { formatDuration } from "../../utils/format";

// Shown only while critical alerts are open: what needs attention first, as
// one real button that opens the Critical drill-down.
export function CriticalCallout({ criticalCount, agentId, onOpen }) {
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    if (!criticalCount) {
      setDetail(null);
      return undefined;
    }
    let cancelled = false;
    getCriticalPanel(agentId)
      .then((data) => {
        if (!cancelled) setDetail(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [criticalCount, agentId]);

  if (!criticalCount || !detail?.oldest_title) return null;

  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-status-rose-text/40 bg-status-rose-background px-4 py-3 text-start outline-none transition-colors duration-150 ease-out hover:border-status-rose-text focus-visible:ring-2 focus-visible:ring-border-focus-ring"
    >
      <CircleAlert className="size-5 shrink-0 text-status-rose-text" aria-hidden="true" />
      <span className="shrink-0 text-body-medium text-status-rose-text">
        {criticalCount} critical alert{criticalCount === 1 ? "" : "s"} need attention
      </span>
      <span className="min-w-0 flex-1 truncate text-body-regular text-text-secondary">
        Oldest: {detail.oldest_title}, {formatDuration(detail.oldest_age_seconds)} ago
        {detail.sla_breached ? " · SLA breached" : ""}
      </span>
      <span className="flex shrink-0 items-center gap-0.5 text-body-medium text-text-primary">
        View
        <ChevronRight className="size-4" aria-hidden="true" />
      </span>
    </button>
  );
}
