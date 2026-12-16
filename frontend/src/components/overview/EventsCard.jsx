import { useState } from "react";
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from "@/components/base/table/table";
import { HourColumns } from "../charts/HourColumns";
import { formatLocalHour } from "../../utils/time";
import { OverviewCard, CardAction, ViewToggle } from "./OverviewCard";

// Events over the window: just the hourly columns (busiest hours lit and
// labelled) or the same numbers as a table. The total and its change live
// once, in the KPI strip above; peak and averages are in the drill-down.
export function EventsCard({ kpi, window, onOpen }) {
  const bars = kpi?.sparkline ?? [];
  const [asTable, setAsTable] = useState(false);

  return (
    <OverviewCard
      title={`Events over the last ${window}`}
      action={
        <div className="flex items-center gap-2">
          <ViewToggle asTable={asTable} onChange={setAsTable} />
          <CardAction onPress={onOpen}>Details</CardAction>
        </div>
      }
    >
      {asTable ? (
        <div className="max-h-[300px] overflow-y-auto">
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
        <div className="px-3 pb-3">
          <HourColumns points={bars} height={240} highlightPeak />
        </div>
      )}
    </OverviewCard>
  );
}
