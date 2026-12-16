import { useEffect, useState } from "react";
import { cx } from "@/utils/cx";
import { getAgentsPanel } from "../../api/dashboard";
import { useScope } from "../../context/ScopeContext";
import { OverviewCard } from "./OverviewCard";

const DOT = { connected: "bg-status-lime-text", disconnected: "bg-status-orange-text", pending: "bg-text-tertiary" };
const REFRESH_MS = 30_000;

// Devices, most alerts first, each with the log sources it ships (matched
// by host name from the summary's top sources), so one list answers both
// "which machine" and "which log". A row scopes the whole Overview to that
// device (the same scope switch the device links elsewhere use).
export function DevicesCard({ timeWindow, sources }) {
  const { setScope } = useScope();
  const [agents, setAgents] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      getAgentsPanel(timeWindow)
        .then((data) => !cancelled && setAgents(data?.agents ?? []))
        .catch(() => !cancelled && setAgents((prev) => prev ?? []));
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [timeWindow]);

  const rows = [...(agents ?? [])].sort((a, b) => b.alert_count - a.alert_count || b.event_count - a.event_count);
  const sourcesFor = (agent) => (sources ?? []).filter((s) => s.host && s.host === agent.hostname).map((s) => s.name);

  return (
    <OverviewCard title="Devices">
      {rows.length === 0 ? (
        <p className="px-5 pt-1 pb-5 text-body-regular text-text-tertiary">
          {agents === null ? "Loading devices…" : "No devices yet."}
        </p>
      ) : (
        <ul className="flex flex-col px-3 pb-3">
          {rows.map((a) => {
            const logs = sourcesFor(a);
            return (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => setScope({ mode: "agent", agentId: a.id })}
                  aria-label={`${a.name}, ${a.status}, ${a.alert_count} alerts. Show only this device`}
                  className="flex w-full cursor-pointer items-start gap-3 rounded-xl border-0 bg-transparent px-2 py-2.5 text-start outline-none transition-colors duration-150 ease-out hover:bg-background-secondary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                >
                  <span
                    className={cx("mt-1.5 size-2 shrink-0 rounded-full", DOT[a.status] ?? DOT.pending)}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body-2-medium text-text-primary">{a.name}</span>
                    <span className="block truncate text-body-2-regular text-text-tertiary">
                      {[a.status, ...logs].join(" · ")}
                    </span>
                  </span>
                  <span className="shrink-0 text-body-2-regular text-text-secondary tabular-nums">
                    {a.alert_count} alert{a.alert_count === 1 ? "" : "s"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </OverviewCard>
  );
}
