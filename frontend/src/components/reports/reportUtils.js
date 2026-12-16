// Shared helpers for the Reports page and its tab components.

// Matches backend report_service._PERIOD_DAYS exactly, so the period
// stepper always lands on the same window the backend would compute.
export const REPORT_TYPE_STEP_DAYS = { daily: 1, weekly: 7, monthly: 30 };
export const REPORT_TYPE_OPTIONS = [
  { key: "daily", label: "Daily" },
  { key: "weekly", label: "Weekly" },
  { key: "monthly", label: "Monthly" },
];
export const COMPARE_LABEL = { daily: "Previous day", weekly: "Previous week", monthly: "Previous 30 days" };

export const TREND_ARROW = { up: "▲", down: "▼", flat: "•" };

// Report type -> Chip colour.
export const TYPE_CHIP = {
  daily: "cyan",
  weekly: "purple",
  monthly: "blue",
  compliance: "lime",
  custom: "neutral",
};

// Compliance / agent status -> Chip colour.
export const CONTROL_CHIP = { pass: "lime", review: "yellow" };
export const CONTROL_LABEL = { pass: "Pass", review: "Review", "n/a": "N/A" };
export const AGENT_CHIP = { connected: "lime", disconnected: "orange", pending: "neutral" };

export function today() {
  return new Date().toISOString().slice(0, 10);
}

// `today()` above is computed in UTC (`new Date().toISOString()`), so this
// must parse/shift in UTC too: parsing as local midnight and converting back
// through toISOString() silently loses/gains a day in any timezone ahead of
// UTC (confirmed live: a single "previous day" click jumped 2 days in UTC+8).
export function shiftDate(dateStr, days) {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function downloadBlob(blob, filename) {
  const blobUrl = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}

function kpiValue(data, label) {
  return data?.kpis?.find((k) => k.label === label)?.value;
}

// Built from whatever fields that report *type* actually has, rather than
// forcing a fixed "N events / N alerts / N incidents" shape onto types that
// don't track all three (e.g. weekly has no incident counts at all).
export function summarizeReport(r) {
  const d = r.data || {};
  if (r.type === "compliance") {
    const rows = d.framework_rows || [];
    const passCount = rows.filter((row) => row.status === "pass").length;
    return rows.length ? `${passCount}/${rows.length} controls passing` : "No controls evaluated";
  }
  const parts = [];
  const events = kpiValue(d, "Events ingested");
  if (events != null) parts.push(`${events} events`);
  const alerts = kpiValue(d, "Alerts created") ?? d.alerts_total;
  if (alerts != null) parts.push(`${alerts} alerts`);
  if (r.type === "daily" && d.agent_summary) parts.push(d.agent_summary);
  if (r.type === "monthly") {
    const opened = kpiValue(d, "Incidents opened");
    const resolved = kpiValue(d, "Incidents resolved");
    if (opened != null) parts.push(`${opened} incidents opened`);
    if (resolved != null) parts.push(`${resolved} resolved`);
  }
  return parts.length ? parts.join(" · ") : "No summary available";
}
