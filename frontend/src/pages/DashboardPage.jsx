import { useEffect, useState } from "react";
import { getDashboardSummary } from "../api/dashboard";
import { useScope } from "../context/ScopeContext";
import { SetupLockOverlay } from "../components/common/SetupLockOverlay";
import { Button } from "@/components/base/buttons/button";
import { Skeleton } from "@/components/base/skeleton/skeleton";
import { TimeWindowControl } from "../components/overview/TimeWindowControl";
import { StatusStrip } from "../components/overview/StatusStrip";
import { CriticalCallout } from "../components/overview/CriticalCallout";
import { OverviewKpis } from "../components/overview/OverviewKpis";
import { EventsCard } from "../components/overview/EventsCard";
import { SeverityCard } from "../components/overview/SeverityCard";
import { TopRulesCard } from "../components/overview/TopRulesCard";
import { AlertTable } from "../components/overview/AlertTable";
import { TopSourcesTable } from "../components/overview/TopSourcesTable";
import { OverviewAlertModal } from "../components/overview/OverviewAlertModal";
import { ageText } from "../components/overview/format";
import MetricPanel from "../components/dashboard/MetricPanel";

// Overview, rebuilt on BoardUI components (UI overhaul, phase 2). The data
// flow is unchanged: one summary endpoint, polled, scoped to the selected
// agent; each card opens a drill-down drawer (MetricPanel).

// KPI keys map straight onto panel types except "critical", which already
// has its own dedicated Critical panel with SLA context beyond the KPI's
// raw count.
const KPI_PANEL_TYPES = {
  events: "events",
  alerts: "alerts",
  critical: "critical",
  ingestion: "ingestion",
  risk: "risk",
};

// Per explicit user request: fast enough that the charts visibly redraw
// instead of only ever changing on a page reload. Worth knowing what this
// actually buys, honestly: the agent itself only ships a new batch every
// 30s (agent/tp_agent.py's own heartbeat/collection cadence), so genuinely
// new data still only ever lands roughly every 30s regardless of how often
// this polls — polling faster than that shortens the *worst-case delay*
// before a new batch shows up (up to ~2s instead of up to ~30s), it doesn't
// manufacture motion between real batches. The real cost is real: this
// endpoint runs ~15 separate GROUP BY/COUNT queries per call (see
// dashboard_service.get_dashboard_summary), so this is 15x the query
// volume of the previous 30s interval, per open Overview tab. Fine at this
// project's current scale; worth revisiting (e.g. a cheaper summary
// endpoint, or server-push instead of polling) if concurrent open
// dashboards ever becomes large.
const REFRESH_INTERVAL_MS = 2_000;

export default function DashboardPage() {
  const { scope } = useScope();
  const scopedAgentId = scope.mode === "agent" ? scope.agentId : undefined;
  const [timeWindow, setTimeWindow] = useState("24h");
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [openPanel, setOpenPanel] = useState(null);
  const [openAlertId, setOpenAlertId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(false);
    getDashboardSummary(timeWindow, scopedAgentId)
      .then((data) => {
        if (!cancelled) setSummary(data);
      })
      .catch(() => {
        // Without this the first-load failure was an unhandled rejection
        // and the page rendered nothing at all (summary stayed null).
        if (!cancelled) setLoadError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    // Silent background refresh — no loading spinner, no flash beyond the
    // per-KPI update highlight (see KpiCard's flash-on-change).
    const interval = setInterval(() => {
      getDashboardSummary(timeWindow, scopedAgentId)
        .then((data) => {
          if (!cancelled) {
            setSummary(data);
            setLoadError(false);
          }
        })
        .catch(() => {});
    }, REFRESH_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [timeWindow, scopedAgentId, reloadKey]);

  if (loading && !summary) {
    return (
      <SetupLockOverlay>
        <div
          className="bui-scope flex flex-1 flex-col gap-4 overflow-hidden px-6 pt-6"
          aria-busy="true"
          aria-label="Loading dashboard"
        >
          <Skeleton className="h-9 w-64 rounded-lg" />
          <Skeleton className="h-12 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      </SetupLockOverlay>
    );
  }
  if (!summary) {
    return (
      <SetupLockOverlay>
        <div
          role="alert"
          className="bui-scope flex flex-1 flex-col items-center justify-center gap-3 text-body-regular text-text-secondary"
        >
          {loadError ? "Couldn't load the dashboard." : "No dashboard data yet."}
          <Button variant="secondary" onClick={() => setReloadKey((k) => k + 1)}>
            Try again
          </Button>
        </div>
      </SetupLockOverlay>
    );
  }

  const criticalCount = Number(summary.kpis.find((k) => k.key === "critical")?.value || 0);

  return (
    <SetupLockOverlay hideOfflineBanner>
      {({ agentOfflineOnly }) => {
        // While agents are offline the data is real but stale: colours stay
        // true and each card says how old its data is (the status strip
        // carries the offline message itself).
        const age = agentOfflineOnly ? ageText(summary.banner.last_received_at) : null;
        const note = age ? `Last data ${age}` : undefined;
        return (
          <div
            className="bui-scope flex min-h-0 flex-1 overflow-hidden"
            style={{ animation: "tp-fade 200ms ease-out" }}
          >
            <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
              <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-separator-border px-6 pt-6 pb-5">
                <div className="min-w-0">
                  <h1 className="text-title-1-semibold text-text-primary">Detection posture</h1>
                  <p className="mt-1 text-body-regular text-text-secondary">
                    What your agents reported in the last {timeWindow}.
                  </p>
                </div>
                <TimeWindowControl value={timeWindow} onChange={setTimeWindow} />
              </header>

              <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 pt-5 pb-8 *:shrink-0">
                <StatusStrip
                  banner={summary.banner}
                  offline={agentOfflineOnly}
                  onOpenAgents={() => setOpenPanel({ type: "agents" })}
                />
                <CriticalCallout
                  criticalCount={criticalCount}
                  agentId={scopedAgentId}
                  onOpen={() => setOpenPanel({ type: "critical" })}
                />

                <OverviewKpis
                  kpis={summary.kpis.filter((k) => k.key !== "ingestion")}
                  onSelect={(key) => setOpenPanel({ type: KPI_PANEL_TYPES[key] || key })}
                />

                <EventsCard
                  kpi={summary.kpis.find((k) => k.key === "events")}
                  ingest={summary.ingest}
                  window={timeWindow}
                  note={note}
                  onOpen={() => setOpenPanel({ type: "events" })}
                />

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                  <SeverityCard
                    bars={summary.severity_breakdown}
                    note={note}
                    onSelect={(severity) => setOpenPanel({ type: "severity", key: severity })}
                  />
                  <TopRulesCard
                    rows={summary.top_alert_types}
                    note={note}
                    onSelect={(ruleId) => ruleId && setOpenPanel({ type: "rule", key: ruleId })}
                  />
                  <TopSourcesTable rows={summary.top_sources} note={note} />
                </div>

                <AlertTable items={summary.alert_queue} note={note} onOpen={setOpenAlertId} />
              </div>
            </div>

            <MetricPanel panel={openPanel} timeWindow={timeWindow} onClose={() => setOpenPanel(null)} />
            <OverviewAlertModal
              alertId={openAlertId}
              onClose={() => setOpenAlertId(null)}
              onChanged={() => setReloadKey((k) => k + 1)}
            />
          </div>
        );
      }}
    </SetupLockOverlay>
  );
}
