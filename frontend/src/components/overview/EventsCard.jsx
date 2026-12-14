import { useState } from "react";
import { Chip } from "@/components/base/badges/chip";
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from "@/components/base/table/table";
import { useCountUp } from "@/hooks/use-count-up";
import { HourColumns } from "../charts/HourColumns";
import { formatLocalHour } from "../../utils/time";
import { OverviewCard, CardAction, ViewToggle } from "./OverviewCard";
import { changeText } from "./format";

function formatAvg(avg) {
  if (typeof avg !== "number") return "—";
  return avg % 1 === 0 ? avg.toLocaleString() : avg.toFixed(1);
}

// Events over the window: the total counts up as it changes, the change vs
// the previous period sits beside it as a neutral chip (more events is not
// good or bad), hourly Chart.js columns fill the card, and three supporting
// numbers sit underneath. Total and change come from the Events KPI, so the
// card and the KPI strip above it always show the same figures.
export function EventsCard({ kpi, ingest, window, onOpen, note }) {
  const bars = kpi?.sparkline ?? [];
  const total = Number(String(kpi?.value ?? 0).replace(/[^\d.]/g, "")) || 0;
  const shown = useCountUp(total);
  const delta = kpi?.delta;
  const [asTable, setAsTable] = useState(false);

  const stats = [
    {
      label: "Peak hour",
      value: formatLocalHour(ingest?.peak_hour_start) ?? ingest?.peak_hour_label ?? "—",
      sub: `${ingest?.peak_count?.toLocaleString() ?? "0"} events`,
    },
    { label: "Average per hour", value: formatAvg(ingest?.avg_per_hour), sub: "events" },
    { label: "Ingestion", value: ingest?.status === "healthy" ? "Healthy" : "Quiet", sub: "last 60 seconds" },
  ];

  return (
    <OverviewCard
      title={`Events over the last ${window}`}
      note={note}
      action={
        <div className="flex items-center gap-2">
          <ViewToggle asTable={asTable} onChange={setAsTable} />
          <CardAction onPress={onOpen}>Details</CardAction>
        </div>
      }
    >
      <div className="flex flex-wrap items-center gap-2 px-5">
        <p className="text-title-1-medium text-text-primary tabular-nums">{Math.round(shown).toLocaleString()}</p>
        <Chip variant="bold" color="neutral">
          {changeText(delta, kpi?.value)} vs previous period
        </Chip>
      </div>

      {asTable ? (
        <div className="mt-3 max-h-[300px] overflow-y-auto">
          <Table aria-label={`Events per hour, last ${window}`} size="sm" className="tp-quiet-table">
            <TableHeader>
              <TableColumn id="hour" isRowHeader>
                Hour
              </TableColumn>
              <TableColumn id="events">Events</TableColumn>
            </TableHeader>
            <TableBody items={bars.map((b, i) => ({ ...b, id: b.bucket_start ?? i }))}>
              {(b) => (
                <TableRow id={b.id}>
                  <TableCell>
                    <span className="text-text-secondary">{formatLocalHour(b.bucket_start) ?? b.hour_label}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-text-primary tabular-nums">{b.count}</span>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="px-3 pt-3 pb-2">
          <HourColumns points={bars} height={260} highlightPeak />
        </div>
      )}

      <dl className="m-0 grid grid-cols-1 border-t border-separator-border sm:grid-cols-3">
        {stats.map((s, i) => (
          <div
            key={s.label}
            className={i > 0 ? "border-t border-separator-border px-5 py-3 sm:border-t-0 sm:border-s" : "px-5 py-3"}
          >
            <dt className="text-body-regular text-text-secondary">{s.label}</dt>
            <dd className="m-0 mt-0.5 text-headline-medium text-text-primary tabular-nums">{s.value}</dd>
            <dd className="m-0 text-body-2-regular text-text-tertiary">{s.sub}</dd>
          </div>
        ))}
      </dl>
    </OverviewCard>
  );
}
