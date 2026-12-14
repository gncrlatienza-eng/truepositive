import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from "@/components/base/table/table";
import { OverviewCard } from "./OverviewCard";

// Which log sources raise the most alerts, as a BoardUI table with each
// source's share drawn as a thin neutral bar beside the count.
export function TopSourcesTable({ rows }) {
  return (
    <OverviewCard title="Top sources">
      <Table aria-label="Top sources by alert count" size="sm">
        <TableHeader>
          <TableColumn id="source" isRowHeader>
            Source
          </TableColumn>
          <TableColumn id="host">Host</TableColumn>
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
              <TableCell className="text-text-primary">{s.name}</TableCell>
              <TableCell className="whitespace-nowrap text-text-secondary">{s.host ?? "—"}</TableCell>
              <TableCell>
                <div className="flex items-center gap-3">
                  <span
                    className="h-1.5 w-16 overflow-hidden rounded-full bg-background-tertiary-default"
                    aria-hidden="true"
                  >
                    <span
                      className="block h-full rounded-full bg-text-secondary"
                      style={{ width: `${Math.min(100, Math.max(0, s.pct))}%` }}
                    />
                  </span>
                  <span className="text-text-secondary tabular-nums">
                    {s.count} <span className="text-text-tertiary">· {s.pct}%</span>
                  </span>
                </div>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </OverviewCard>
  );
}
