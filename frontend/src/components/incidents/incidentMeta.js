import { Link2, RefreshCw, Sparkles, StickyNote, Unlink, UserMinus, UserPlus } from "lucide-react";

// Shared by the Incidents page and the incident window, so status wording,
// colours and the risk bands stay in one place.
export const STATUS_LABEL = {
  open: "Open",
  investigating: "Investigating",
  resolved: "Resolved",
  false_positive: "False positive",
};
export const STATUS_CHIP = { open: "neutral", investigating: "orange", resolved: "lime", false_positive: "gray" };
export const CLOSED_STATUSES = new Set(["resolved", "false_positive"]);

export const HISTORY_ICON = {
  created: Sparkles,
  status_changed: RefreshCw,
  assigned: UserPlus,
  unassigned: UserMinus,
  note_added: StickyNote,
  alert_linked: Link2,
  alert_unlinked: Unlink,
};

// The same four bands IntelPage's reputation gauge uses for a 0-100 score,
// so "risk" reads the same everywhere. Chip colours follow the app rule:
// red only for the top band.
const RISK_BANDS = [
  { max: 25, chip: "lime", label: "Low" },
  { max: 50, chip: "yellow", label: "Medium" },
  { max: 75, chip: "orange", label: "Elevated" },
  { max: 101, chip: "rose", label: "High" },
];

export function riskBand(score) {
  return RISK_BANDS.find((b) => score < b.max) || RISK_BANDS[RISK_BANDS.length - 1];
}

// Time left on the response deadline, or why there isn't one.
export function slaText(incident) {
  if (CLOSED_STATUSES.has(incident.status)) return null;
  if (incident.sla_breached) return "SLA breached";
  const remaining = Math.max(0, new Date(incident.created_at).getTime() + incident.sla_hours * 3_600_000 - Date.now());
  const hours = Math.floor(remaining / 3_600_000);
  const mins = Math.floor((remaining % 3_600_000) / 60_000);
  return `${hours}h ${mins}m left on SLA`;
}
