import { Activity, Bell, Gauge, ShieldAlert } from "lucide-react";
import { StatCards } from "@/components/application/dashboard/stat-cards";
import { formatLocalHour } from "../../utils/time";

// More open alerts, critical alerts or risk is bad news, so a rise reads
// rose and a fall lime. Event volume is neither good nor bad: neutral.
const BAD_WHEN_RISING = new Set(["alerts", "critical", "risk"]);
const ICONS = { events: Activity, alerts: Bell, critical: ShieldAlert, risk: Gauge };

function deltaText(delta) {
  if (delta == null) return "0%";
  return `${delta > 0 ? "+" : delta < 0 ? "−" : ""}${Math.abs(delta)}%`;
}

function deltaColor(kpi) {
  if (kpi.delta == null || kpi.delta === 0 || !BAD_WHEN_RISING.has(kpi.key)) return "neutral";
  return kpi.delta > 0 ? "rose" : "lime";
}

// The KPI row as BoardUI's sparkline stat strip: label, value, change vs
// the previous period, and an hour-by-hour trend you can hover. Each cell
// opens that metric's drill-down.
export function OverviewKpis({ kpis, onSelect }) {
  const stats = kpis.map((kpi) => ({
    key: kpi.key,
    icon: ICONS[kpi.key] ?? Activity,
    label: kpi.label,
    value: String(kpi.value),
    delta: deltaText(kpi.delta),
    deltaColor: deltaColor(kpi),
    series: (kpi.sparkline ?? []).map((p) => p.count),
    seriesLabels: (kpi.sparkline ?? []).map((p) => formatLocalHour(p.bucket_start) ?? p.hour_label),
  }));

  return <StatCards variant="sparkline" stats={stats} onSelect={(stat) => onSelect(stat.key)} />;
}
