import { useEffect, useState } from "react";
import { theme } from "../../styles/theme";
import { Chip } from "@/components/base/badges/chip";
import { OverviewCard, SEVERITY_CHIP } from "../overview/OverviewCard";
import { severityLabel } from "../../utils/severity";

function clock(ms) {
  // 24-hour, like the timestamps in a real event log.
  return new Date(ms).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
}

function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

function EventFeed({ stream }) {
  return (
    <div className="lp-feed" aria-label="Incoming Windows events (sample)">
      <div className="lp-feed-head">
        <span className="lp-live-dot" aria-hidden="true" />
        Incoming events
        <span className="lp-feed-sources">Security, PowerShell, System</span>
      </div>
      <ol className="lp-feed-lines">
        {stream.map((line) => (
          <li
            key={line.key}
            className={line.detection ? "lp-feed-line is-detection" : "lp-feed-line"}
            style={line.detection ? { "--lp-sev": theme.color.severity[line.detection.severity] } : undefined}
          >
            <span className="lp-feed-time">{clock(line.at)}</span>
            <span className="lp-feed-host">{line.host}</span>
            <span className="lp-feed-id">{line.id}</span>
            <span className="lp-feed-text">
              {line.text}
              {line.detail && <span className="lp-feed-detail"> {line.detail}</span>}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function AlertCard({ detection, detectedAt }) {
  const now = useNow();
  const secs = Math.max(0, Math.round((now - detectedAt) / 1000));
  return (
    <div className="bui-scope lp-alert">
      <OverviewCard
        title={detection.title}
        note={`${detection.host}, detected ${secs < 2 ? "just now" : `${secs}s ago`}`}
        action={
          <Chip variant="bold" color={SEVERITY_CHIP[detection.severity] ?? "neutral"}>
            {severityLabel(detection.severity)}
          </Chip>
        }
      >
        <div className="flex flex-col gap-4 px-5 pb-5">
          <p className="m-0 text-body-regular text-text-primary">{detection.summary}</p>
          <div>
            <p className="m-0 text-body-medium text-text-primary">What to do</p>
            <p className="m-0 text-body-2-regular text-text-secondary">{detection.next}</p>
          </div>
          <dl className="m-0 grid grid-cols-2 gap-3 border-t border-border-table pt-4 text-body-2-regular max-sm:grid-cols-1">
            <div>
              <dt className="text-text-tertiary">Rule</dt>
              <dd className="m-0 text-text-primary">{detection.rule}</dd>
            </div>
            <div>
              <dt className="text-text-tertiary">MITRE ATT&amp;CK</dt>
              <dd className="m-0 text-text-primary">{detection.mitre}</dd>
            </div>
          </dl>
        </div>
      </OverviewCard>
    </div>
  );
}

export default function LivePipeline({ stream, active, activeAt }) {
  return (
    <div className="lp-pipeline">
      <EventFeed stream={stream} />
      <div className="lp-pipeline-link" aria-hidden="true">
        <span key={activeAt} className="lp-pipeline-pulse" />
      </div>
      {/* Keyed on the detection time: each new alert remounts and plays its arrival once. */}
      <AlertCard key={activeAt} detection={active} detectedAt={activeAt} />
    </div>
  );
}
