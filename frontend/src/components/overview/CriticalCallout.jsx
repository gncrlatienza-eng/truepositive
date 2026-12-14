import { useEffect, useState } from "react";
import { CircleAlert, ChevronRight } from "lucide-react";
import { Chip } from "@/components/base/badges/chip";
import { getCriticalPanel } from "../../api/dashboard";
import { formatDuration } from "../../utils/format";
import { STATUS_CHIP } from "./OverviewCard";

const SHOWN = 3;

function ageSeconds(iso) {
  return Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
}

// Shown only while critical alerts are open: a summary line ("View all"
// opens the Critical drill-down), then the oldest unresolved critical
// alerts, each opening its own alert window so it can be acted on here.
export function CriticalCallout({ criticalCount, agentId, onOpen, onOpenAlert }) {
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

  if (!criticalCount || !detail) return null;

  // Oldest first among the unresolved ones the panel returns.
  const items = (detail.recent ?? [])
    .filter((a) => a.status !== "resolved")
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
    .slice(0, SHOWN);

  return (
    <section
      aria-label="Critical alerts"
      className="rounded-2xl border border-status-rose-text/40 bg-status-rose-background"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 pt-3 pb-2">
        <CircleAlert className="size-5 shrink-0 text-status-rose-text" aria-hidden="true" />
        <h2 className="text-body-medium text-status-rose-text">
          {criticalCount} critical alert{criticalCount === 1 ? "" : "s"} need attention
        </h2>
        {detail.sla_breached && (
          <Chip variant="bold" color="rose">
            SLA breached
          </Chip>
        )}
        <button
          type="button"
          onClick={onOpen}
          className="ms-auto flex cursor-pointer items-center gap-0.5 rounded-md border-0 bg-transparent text-body-medium text-text-primary outline-none hover:text-text-secondary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
        >
          View all
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      </div>
      {items.length > 0 && (
        <ul className="flex flex-col px-2 pb-2">
          {items.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => onOpenAlert(a.id)}
                className="flex w-full cursor-pointer items-center gap-3 rounded-xl border-0 bg-transparent px-2 py-2 text-start outline-none transition-colors duration-150 ease-out hover:bg-background-secondary-default/60 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              >
                <span className="min-w-0 flex-1 truncate text-body-regular text-text-primary">{a.title}</span>
                <span className="shrink-0 text-body-2-regular text-text-secondary tabular-nums">
                  {formatDuration(ageSeconds(a.created_at))} ago
                </span>
                <Chip variant="bold" color={STATUS_CHIP[a.status] ?? "neutral"} className="shrink-0">
                  {a.status}
                </Chip>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
