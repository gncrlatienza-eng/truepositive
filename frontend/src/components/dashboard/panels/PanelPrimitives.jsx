import { Chip } from "@/components/base/badges/chip";
import { cx } from "@/utils/cx";
import { HourColumns } from "../../charts/HourColumns";
import { formatTimestamp } from "../../../utils/format";
import { severityLabel } from "../../../utils/severity";
import { SEVERITY_CHIP, STATUS_CHIP } from "../../overview/OverviewCard";

// Building blocks for the drill-down drawer panels (UI overhaul): BoardUI
// type and colour tokens, sentence-case section titles, neutral bars, and
// chips for severity and status, matching the Overview cards.

const SEVERITY_TEXT = {
  critical: "text-status-rose-text",
  high: "text-status-orange-text",
  medium: "text-status-yellow-text",
  ok: "text-status-lime-text",
};

export function PanelStack({ children }) {
  return <div className="flex flex-col gap-6">{children}</div>;
}

// The panel's headline number. `severity` tints it with that severity's
// status colour; everything else stays primary text.
export function BigStat({ value, label, severity }) {
  return (
    <div>
      <p className={cx("text-display-4-medium", severity ? SEVERITY_TEXT[severity] : "text-text-primary")}>{value}</p>
      {label && <p className="mt-1 text-body-regular text-text-secondary">{label}</p>}
    </div>
  );
}

export function Section({ title, hint, children }) {
  return (
    <section className="flex flex-col gap-2.5">
      {title && (
        <div>
          <h3 className="text-body-medium text-text-primary">{title}</h3>
          {hint && <p className="mt-0.5 text-body-2-regular text-text-tertiary">{hint}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

// Explanatory copy (how a score is calculated, what an SLA means).
export function Note({ children, tone }) {
  return (
    <p className={cx("text-body-2-regular", tone === "bad" ? "text-status-rose-text" : "text-text-secondary")}>
      {children}
    </p>
  );
}

export function StatGrid({ children }) {
  return <div className="grid grid-cols-2 gap-3">{children}</div>;
}

export function Stat({ label, value, sub }) {
  return (
    <div className="rounded-xl bg-background-primary-default px-3 py-2.5">
      <p className="text-body-2-regular text-text-secondary">{label}</p>
      <p className="mt-0.5 text-headline-medium text-text-primary tabular-nums">{value}</p>
      {sub && <p className="text-body-2-regular text-text-tertiary">{sub}</p>}
    </div>
  );
}

export function EmptyNote({ children = "No data yet." }) {
  return <p className="text-body-2-regular text-text-tertiary">{children}</p>;
}

// A labelled share: name and "count · pct%" over a thin neutral bar.
export function RowBar({ label, count, pct }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-body-2-regular">
        <span className="min-w-0 truncate text-text-primary">{label}</span>
        <span className="shrink-0 text-text-secondary tabular-nums">
          {count} · {pct}%
        </span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-background-tertiary-default" aria-hidden="true">
        <div
          className="h-full rounded-full bg-text-secondary"
          style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
        />
      </div>
    </div>
  );
}

// A plain label/value line in a hairline-separated list.
export function KeyValueList({ rows }) {
  return (
    <ul className="flex flex-col">
      {rows.map((r) => (
        <li
          key={r.key}
          className="flex items-baseline justify-between gap-3 border-b border-separator-border py-2 text-body-2-regular last:border-b-0"
        >
          <span className="min-w-0 truncate text-text-primary">{r.label}</span>
          <span className="shrink-0 text-text-secondary tabular-nums">{r.value}</span>
        </li>
      ))}
    </ul>
  );
}

// Severity counts as chips ("Critical 14").
export function SeverityCounts({ items }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((b) => (
        <Chip key={b.severity} variant="bold" color={SEVERITY_CHIP[b.severity] ?? "neutral"}>
          {severityLabel(b.severity)} {b.count}
        </Chip>
      ))}
    </div>
  );
}

export function HourlyChart({ points }) {
  return <HourColumns points={points} height={160} />;
}

// A compact alert list for the drawer: severity, title, when and where,
// status. Read-only; alerts are worked from the Alerts page or the queue.
export function PanelAlertList({ items, emptyMessage = "No alerts yet." }) {
  if (!items || items.length === 0) return <EmptyNote>{emptyMessage}</EmptyNote>;
  return (
    <ul className="flex flex-col">
      {items.map((a) => (
        <li key={a.id} className="flex items-start gap-3 border-b border-separator-border py-2.5 last:border-b-0">
          <Chip variant="bold" color={SEVERITY_CHIP[a.severity] ?? "neutral"} className="mt-0.5 shrink-0">
            {severityLabel(a.severity)}
          </Chip>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-body-2-medium text-text-primary">{a.title}</p>
            <p className="mt-0.5 truncate text-body-2-regular text-text-tertiary">
              {formatTimestamp(a.created_at)}
              {a.source_label ? ` · ${a.source_label}` : ""}
            </p>
          </div>
          <Chip variant="bold" color={STATUS_CHIP[a.status] ?? "neutral"} className="mt-0.5 shrink-0">
            {a.status}
          </Chip>
        </li>
      ))}
    </ul>
  );
}
