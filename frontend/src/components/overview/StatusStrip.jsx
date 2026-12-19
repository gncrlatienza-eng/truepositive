import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { cx } from "@/utils/cx";

// No red here: agents being offline is a system state, and red is kept for
// critical security alerts. Partly or fully offline both read orange.
const DOT_TONE = {
  ok: "bg-status-lime-text",
  warn: "bg-status-orange-text",
  bad: "bg-status-orange-text",
  idle: "bg-text-tertiary",
};

function agoLabel(iso, nowMs) {
  if (!iso) return "no data received yet";
  const secs = Math.max(0, Math.round((nowMs - new Date(iso).getTime()) / 1000));
  if (secs < 60) return `last batch ${secs}s ago`;
  const mins = Math.round(secs / 60);
  if (mins < 60) return `last batch ${mins}m ago`;
  return `last batch ${Math.round(mins / 60)}h ago`;
}

// Pipeline health in one line: are events arriving, how many agents are
// online (opens the Agents drill-down), and the live rate. The dot pulses
// once per real batch, not on a loop, so the motion means something.
//
// `offline` (every agent offline after setup was done): the strip itself
// says so, with what to do, replacing the separate page-level banner. It
// stays a quiet neutral line with an orange dot: red is kept for critical
// security alerts, and stale data is a system state, not one of those.
export function StatusStrip({ banner, onOpenAgents, offline = false }) {
  const flowing = banner.events_flowing;
  const agentsTone =
    banner.agents_total === 0
      ? "idle"
      : banner.agents_online === banner.agents_total
        ? "ok"
        : banner.agents_online === 0
          ? "bad"
          : "warn";

  const prevReceivedAt = useRef(banner.last_received_at);
  const [beat, setBeat] = useState(false);
  useEffect(() => {
    if (prevReceivedAt.current !== banner.last_received_at) {
      prevReceivedAt.current = banner.last_received_at;
      setBeat(true);
      const t = setTimeout(() => setBeat(false), 1200);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [banner.last_received_at]);

  // "last batch Ns ago" ticks between polls without refetching.
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-border-table bg-background-secondary-default px-4 py-3">
      {offline ? (
        <span className="flex items-center gap-2 text-body-medium text-text-primary">
          <span className={cx("size-2 rounded-full", DOT_TONE.warn)} aria-hidden="true" />
          Agent offline
        </span>
      ) : (
        <span
          className={cx(
            "flex items-center gap-2 text-body-medium",
            flowing ? "text-status-lime-text" : "text-status-orange-text",
          )}
        >
          <span
            className={cx("size-2 rounded-full", beat && "tp-pulse-once", DOT_TONE[flowing ? "ok" : "warn"])}
            style={{ "--tp-pulse-color": "currentColor" }}
            aria-hidden="true"
          />
          {flowing ? "Events flowing" : "No recent events"}
        </span>
      )}

      <span className="h-4 w-px bg-separator-border" aria-hidden="true" />

      <button
        type="button"
        onClick={onOpenAgents}
        className="flex min-h-6 cursor-pointer items-center gap-2 rounded-md border-0 bg-transparent p-0 text-body-medium text-text-secondary max-sm:min-h-8 outline-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      >
        <span className={cx("size-2 rounded-full", DOT_TONE[agentsTone])} aria-hidden="true" />
        Agents online
        <span className="text-text-primary tabular-nums">
          {banner.agents_online}/{banner.agents_total}
        </span>
      </button>

      {offline ? (
        <span className="ms-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-body-regular text-text-secondary">
          <span>
            Last data {agoLabel(banner.last_received_at, nowMs).replace("last batch ", "")}. Relaunch the agent on its
            host to resume.
          </span>
          <Link
            to="/settings"
            className="inline-flex min-h-6 items-center max-sm:min-h-8 rounded-md text-body-medium text-accent-400 no-underline outline-none hover:text-accent-300 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            Settings
          </Link>
        </span>
      ) : (
        <span
          className="ms-auto text-body-regular text-text-secondary tabular-nums"
          title="Average over the last 5 minutes, counted when logs reach the server"
        >
          {banner.events_per_min.toFixed(0)} events/min · {agoLabel(banner.last_received_at, nowMs)}
        </span>
      )}
    </div>
  );
}
