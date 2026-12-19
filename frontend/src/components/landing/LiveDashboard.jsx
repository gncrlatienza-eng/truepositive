import { NeedsAttention } from "../overview/NeedsAttention";
import { OverviewKpis } from "../overview/OverviewKpis";
import { StatusStrip } from "../overview/StatusStrip";

// The app's own Overview, fed by the landing page's simulation: the same
// status line, KPI strip and "Needs attention" list the product shows, drawn
// by the same components, so the preview is the real screen at a smaller
// scope. It is a preview, not a tool, so it is inert (nothing opens, nothing
// takes focus) and the list has no quick actions. New events and alerts from
// the simulation update it as they do in the app.
export default function LiveDashboard({ dashboard }) {
  return (
    <div
      className="bui-scope lp-dash flex flex-col gap-4"
      role="img"
      aria-label="TruePositive overview with sample data"
      inert
    >
      <StatusStrip banner={dashboard.banner} onOpenAgents={() => {}} />
      <OverviewKpis kpis={dashboard.kpis} />
      <NeedsAttention queue={dashboard.queue} criticalCount={0} readOnly />
    </div>
  );
}
