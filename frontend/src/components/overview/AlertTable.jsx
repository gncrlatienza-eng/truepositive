import { Button } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from "@/components/base/table/table";
import { formatTimestamp } from "../../utils/format";
import { severityLabel } from "../../utils/severity";
import { OverviewCard, SEVERITY_CHIP, STATUS_CHIP } from "./OverviewCard";

// The latest alerts as a full-width BoardUI table, one line per alert. A row
// opens the alert's detail window (click, or Enter on the focused row).
// Cell text sits in spans because BoardUI's `.bui-table td` styles outrank
// utility classes on the cell itself.
//
// Quick actions (Acknowledge for open alerts, Resolve for anything not yet
// resolved) appear on hover or keyboard focus, and always on touch screens
// where there is no hover. `onQuickAction(id, status)` saves the change.
export function AlertTable({ items, onOpen, onQuickAction, note }) {
  return (
    <OverviewCard title="Alert queue" note={note}>
      <Table aria-label="Latest alerts" size="sm" className="tp-quiet-table" onRowAction={(key) => onOpen?.(key)}>
        <TableHeader>
          <TableColumn id="time">Time</TableColumn>
          <TableColumn id="severity">Severity</TableColumn>
          <TableColumn id="title" isRowHeader>
            Alert
          </TableColumn>
          <TableColumn id="source">Source</TableColumn>
          <TableColumn id="status">Status</TableColumn>
          <TableColumn id="actions">
            <span className="sr-only">Actions</span>
          </TableColumn>
        </TableHeader>
        <TableBody
          items={items ?? []}
          renderEmptyState={() => (
            <p className="py-6 text-center text-body-regular text-text-tertiary">No alerts yet.</p>
          )}
        >
          {(a) => (
            <TableRow id={a.id} className="group cursor-pointer hover:bg-background-secondary-hover">
              <TableCell>
                <span className="whitespace-nowrap text-text-secondary tabular-nums">
                  {formatTimestamp(a.created_at)}
                </span>
              </TableCell>
              <TableCell>
                <Chip variant="bold" color={SEVERITY_CHIP[a.severity] ?? "neutral"}>
                  {severityLabel(a.severity)}
                </Chip>
              </TableCell>
              <TableCell>
                <span className="block max-w-[640px] truncate font-medium text-text-primary" title={a.title}>
                  {a.title}
                </span>
              </TableCell>
              <TableCell>
                <span className="whitespace-nowrap text-text-secondary">{a.source_label ?? "—"}</span>
              </TableCell>
              <TableCell>
                <Chip variant="bold" color={STATUS_CHIP[a.status] ?? "neutral"}>
                  {a.status}
                </Chip>
              </TableCell>
              <TableCell>
                {/* The row itself opens the alert window; presses on these
                    buttons must not reach it, so they stop here. */}
                <span
                  className="flex justify-end gap-1.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 pointer-coarse:opacity-100"
                  onPointerDown={(e) => e.stopPropagation()}
                  onPointerUp={(e) => e.stopPropagation()}
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                >
                  {a.status === "open" && (
                    <Button variant="secondary" size="xs" onClick={() => onQuickAction?.(a.id, "ack")}>
                      Acknowledge
                    </Button>
                  )}
                  {a.status !== "resolved" && (
                    <Button variant="secondary" size="xs" onClick={() => onQuickAction?.(a.id, "resolved")}>
                      Resolve
                    </Button>
                  )}
                </span>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </OverviewCard>
  );
}
