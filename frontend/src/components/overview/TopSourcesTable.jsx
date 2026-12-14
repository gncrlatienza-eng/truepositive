import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from "@/components/base/table/table";
import { OverviewCard } from "./OverviewCard";

// Which log sources raise the most alerts: a BoardUI table, host under the
// source name (so it fits a third-width card), and each source's share as a
// thin neutral bar beside its count. Cell text sits in spans because
// BoardUI's `.bui-table td` styles outrank utility classes on the cell.
export function TopSourcesTable({ rows, note }) {
  return (
    <OverviewCard title="Top sources" note={note} className="h-full">
      <Table aria-label="Top sources by alert count" size="sm" className="tp-quiet-table">
        <TableHeader>
          <TableColumn id="source" isRowHeader>
            Source
          </TableColumn>
          <TableColumn id="alerts">Alerts</TableColumn>
        </TableHeader>
        <TableBody
          items={rows ?? []}
          renderEmptyState={() => (
            <p className="py-6 text-center text-body-regular text-text-tertiary">No source activity yet.</p>
          )}
        >
          {(s) => (
            <TableRow id={s.source_id}>
              <TableCell>
                <span className="block text-text-primary">{s.name}</span>
                {s.host && <span className="block text-text-tertiary">{s.host}</span>}
              </TableCell>
              <TableCell>
                <span className="flex items-center gap-3">
                  <span
                    className="h-1.5 w-12 shrink-0 overflow-hidden rounded-full bg-background-tertiary-default"
                    aria-hidden="true"
                  >
                    <span
                      className="block h-full rounded-full bg-text-secondary"
                      style={{ width: `${Math.min(100, Math.max(0, s.pct))}%` }}
                    />
                  </span>
                  <span className="whitespace-nowrap text-text-secondary tabular-nums">
                    {s.count} <span className="text-text-tertiary">· {s.pct}%</span>
                  </span>
                </span>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </OverviewCard>
  );
}
