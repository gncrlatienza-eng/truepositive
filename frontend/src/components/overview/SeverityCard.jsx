import { useState } from "react";
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from "@/components/base/table/table";
import { theme } from "../../styles/theme";
import { DonutChart } from "../charts/DonutChart";
import { severityLabel } from "../../utils/severity";
import { OverviewCard, ViewToggle } from "./OverviewCard";

// Active alerts by severity: the existing Chart.js donut (total in the
// centre, a clickable key beside it), inside the new card shell. Clicking
// a segment or key row opens that severity's drill-down.
export function SeverityCard({ bars, onSelect, note }) {
  const segments = bars.map((b) => ({
    value: b.count,
    color: theme.color.severity[b.severity],
    label: severityLabel(b.severity),
    key: b.severity,
  }));
  const total = segments.reduce((sum, seg) => sum + seg.value, 0);
  const [asTable, setAsTable] = useState(false);

  return (
    <OverviewCard
      title="Severity breakdown"
      note={note}
      action={<ViewToggle asTable={asTable} onChange={setAsTable} />}
      className="h-full"
      bodyClassName="flex items-center justify-center"
    >
      {asTable ? (
        <Table aria-label="Active alerts by severity" size="sm" className="tp-quiet-table">
          <TableHeader>
            <TableColumn id="severity" isRowHeader>
              Severity
            </TableColumn>
            <TableColumn id="count">Alerts</TableColumn>
            <TableColumn id="share">Share</TableColumn>
          </TableHeader>
          <TableBody items={segments.map((seg) => ({ ...seg, id: seg.key }))}>
            {(seg) => (
              <TableRow id={seg.id}>
                <TableCell>
                  <span className="text-text-primary">{seg.label}</span>
                </TableCell>
                <TableCell>
                  <span className="text-text-secondary tabular-nums">{seg.value}</span>
                </TableCell>
                <TableCell>
                  <span className="text-text-secondary tabular-nums">
                    {total > 0 ? Math.round((seg.value / total) * 100) : 0}%
                  </span>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      ) : (
        <>
          {/* Donut and legend side by side, so this card is about as tall as
              its neighbours instead of stacking into a tall card that leaves
              the others with empty space underneath. */}
          <div className="flex w-full flex-wrap items-center justify-center gap-x-5 gap-y-3 px-5 pt-1 pb-5">
            <DonutChart
              segments={segments}
              size={150}
              thickness={16}
              centerLabel="active"
              onSelect={onSelect}
              legendContainerID="overview-severity-legend"
            />
            <div id="overview-severity-legend" className="tp-chart-legend" />
          </div>
        </>
      )}
    </OverviewCard>
  );
}
