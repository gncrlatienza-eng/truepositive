import { Card } from "../common/Card";
import { KpiCard } from "../dashboard/KpiCard";
import { StatusBanner } from "../dashboard/StatusBanner";
import { AlertQueueList } from "../dashboard/AlertQueueList";
import Counter from "./bits/Counter";

// The Events count rolls its digits when a batch lands (React Bits Counter;
// it jumps straight to the value under prefers-reduced-motion).
function rollingCount(kpi) {
  return <Counter value={kpi.count} fontSize="inherit" fade={0.15} bounce={0.1} />;
}

// Risk as "18 Medium" with the level as a smaller label, so the value
// doesn't wrap onto two lines in the 2x2 grid.
function riskValue(kpi) {
  return (
    <>
      {kpi.count} <span className="lp-kpi-level">{kpi.level}</span>
    </>
  );
}

const VALUE_RENDERERS = { events: rollingCount, risk: riskValue };

// The app's own Overview components, fed by the landing page's simulation.
// They flash and pulse on new data exactly as they do in the product.
// Laid out to fit one screen on desktop: KPIs 2x2 beside the alert list.
export default function LiveDashboard({ dashboard }) {
  return (
    <div className="lp-dash" aria-label="TruePositive overview with sample data">
      <StatusBanner banner={dashboard.banner} />
      <div className="lp-dash-body">
        <div className="lp-dash-kpis">
          {dashboard.kpis.map((kpi) => (
            // A preview, not a tool: the line shows the shape, so the tiny axis
            // numbers and the in-app help icons are left off.
            <KpiCard key={kpi.key} kpi={kpi} showAxis={false} showHelp={false} renderValue={VALUE_RENDERERS[kpi.key]} />
          ))}
        </div>
        <div className="lp-dash-alerts">
          <Card title="Latest alerts">
            <AlertQueueList items={dashboard.queue} />
          </Card>
        </div>
      </div>
    </div>
  );
}
