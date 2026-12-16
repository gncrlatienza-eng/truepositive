// "Change vs previous period" text for the Overview. A percentage against a
// near-empty previous period says nothing useful ("+2000%"), so: no
// comparison, or nothing before and something now, reads "new"; anything
// past 999% is capped. Arrows, no sign or pill: a quiet text readout.
export function changeText(delta, value) {
  const current = Number(String(value ?? 0).replace(/[^\d.]/g, "")) || 0;
  if (delta == null) return current > 0 ? "new" : "no change";
  if (delta === 0) return "no change";
  const arrow = delta > 0 ? "↑" : "↓";
  if (Math.abs(delta) > 999) return `${arrow} 999%+`;
  return `${arrow} ${Math.round(Math.abs(delta))}%`;
}

// "15m ago" style age for the stale-data note while agents are offline.
export function ageText(iso, nowMs = Date.now()) {
  if (!iso) return null;
  const secs = Math.max(0, Math.round((nowMs - new Date(iso).getTime()) / 1000));
  if (secs < 60) return `${secs}s ago`;
  const mins = Math.round(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  return hours < 48 ? `${hours}h ago` : `${Math.round(hours / 24)}d ago`;
}
