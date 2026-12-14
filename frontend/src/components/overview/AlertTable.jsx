import { Chip } from "@/components/base/badges/chip";
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from "@/components/base/table/table";
import { formatTimestamp } from "../../utils/format";
import { severityLabel } from "../../utils/severity";
import { OverviewCard, SEVERITY_CHIP, STATUS_CHIP } from "./OverviewCard";

// The latest alerts as a BoardUI table: when, how severe, what, where, and
// where it stands. Read-only here; alerts are worked on the Alerts page.
export function AlertTable({ items }) {
  return (
    <OverviewCard title="Alert queue">
      <Table aria-label="Latest alerts" size="sm">
        <TableHeader>
          <TableColumn id="time">Time</TableColumn>
          <TableColumn id="severity">Severity</TableColumn>
          <TableColumn id="title" isRowHeader>
            Alert
          </TableColumn>
          <TableColumn id="source">Source</TableColumn>
          <TableColumn id="status">Status</TableColumn>
        </TableHeader>
        <TableBody
          items={items ?? []}
          renderEmptyState={() => (
            <p className="py-6 text-center text-body-regular text-text-tertiary">No alerts yet.</p>
          )}
        >
          {(a) => (
            <TableRow id={a.id}>
              <TableCell className="whitespace-nowrap text-text-secondary tabular-nums">
                {formatTimestamp(a.created_at)}
              </TableCell>
              <TableCell>
                <Chip variant="bold" color={SEVERITY_CHIP[a.severity] ?? "neutral"}>
                  {severityLabel(a.severity)}
                </Chip>
              </TableCell>
              <TableCell className="min-w-[220px] text-text-primary">
                <span className="line-clamp-2">{a.title}</span>
                {a.rule_label && <span className="block text-body-2-regular text-text-tertiary">{a.rule_label}</span>}
              </TableCell>
              <TableCell className="whitespace-nowrap text-text-secondary">{a.source_label ?? "—"}</TableCell>
              <TableCell>
                <Chip variant="bold" color={STATUS_CHIP[a.status] ?? "neutral"}>
                  {a.status}
                </Chip>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </OverviewCard>
  );
}
