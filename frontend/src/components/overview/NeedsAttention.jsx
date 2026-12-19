import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from "@/components/base/table/table";
import { getCriticalPanel } from "../../api/dashboard";
import { formatTimestamp } from "../../utils/format";
import { severityLabel } from "../../utils/severity";
import { OverviewCard, SEVERITY_CHIP, STATUS_CHIP } from "./OverviewCard";

const SEVERITY_RANK = { critical: 0, high: 1, medium: 2, ok: 3 };
const SLA_SECONDS = 15 * 60; // a critical alert should get a first action within 15 minutes
const MAX_ROWS = 8;

function slaBreached(a) {
  return (
    a.severity === "critical" &&
    a.status === "open" &&
    (Date.now() - new Date(a.created_at).getTime()) / 1000 > SLA_SECONDS
  );
}

// The Overview's focal point: every unresolved alert worth acting on, most
// severe first (then newest). It merges the latest alerts from the summary
// with the open critical alerts, so a critical never falls off the list just
// because newer, milder alerts arrived. A row opens the alert window; quick
// actions (Acknowledge / Resolve) show on hover or keyboard focus, and always
// on touch screens. `refreshKey` changes whenever the Overview reloads.
// `readOnly`: a non-interactive preview (the landing page): rows do not open
// and there are no quick actions.
export function NeedsAttention({ queue, criticalCount, agentId, refreshKey, onOpen, onQuickAction, readOnly = false }) {
  const [criticals, setCriticals] = useState([]);

  useEffect(() => {
    if (!criticalCount) {
      setCriticals([]);
      return undefined;
    }
    let cancelled = false;
    getCriticalPanel(agentId)
      .then((data) => !cancelled && setCriticals(data?.recent ?? []))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [criticalCount, agentId, refreshKey]);

  const byId = new Map();
  for (const a of [...criticals, ...(queue ?? [])]) {
    if (a.status !== "resolved") byId.set(a.id, a);
  }
  const items = [...byId.values()]
    .sort(
      (a, b) =>
        (SEVERITY_RANK[a.severity] ?? 9) - (SEVERITY_RANK[b.severity] ?? 9) ||
        new Date(b.created_at) - new Date(a.created_at),
    )
    .slice(0, MAX_ROWS);

  return (
    <OverviewCard
      title="Needs attention"
      note={criticalCount ? `${criticalCount} critical open` : undefined}
      action={
        readOnly ? undefined : (
          <Link
            to="/app/alerts"
            className="inline-flex min-h-6 items-center max-sm:min-h-8 rounded-md text-body-medium text-accent-400 no-underline outline-none hover:text-accent-300 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            All alerts
          </Link>
        )
      }
      className="h-full"
    >
      <Table
        aria-label="Alerts that need attention"
        size="sm"
        className="tp-quiet-table"
        onRowAction={readOnly ? undefined : (key) => onOpen?.(key)}
      >
        <TableHeader>
          <TableColumn id="severity">Severity</TableColumn>
          <TableColumn id="title" isRowHeader>
            Alert
          </TableColumn>
          <TableColumn id="status" className={readOnly ? "max-sm:hidden" : undefined}>
            Status
          </TableColumn>
          {!readOnly && (
            <TableColumn id="actions">
              <span className="sr-only">Actions</span>
            </TableColumn>
          )}
        </TableHeader>
        <TableBody
          items={items}
          renderEmptyState={() => (
            <p className="py-8 text-center text-body-regular text-text-tertiary">Nothing needs attention right now.</p>
          )}
        >
          {(a) => (
            <TableRow id={a.id} className={readOnly ? "" : "group cursor-pointer hover:bg-background-secondary-hover"}>
              <TableCell>
                <Chip variant="bold" color={SEVERITY_CHIP[a.severity] ?? "neutral"}>
                  {severityLabel(a.severity)}
                </Chip>
              </TableCell>
              <TableCell>
                <span className="block max-w-[560px] truncate font-medium text-text-primary" title={a.title}>
                  {a.title}
                </span>
                <span className="block truncate text-text-tertiary">
                  {formatTimestamp(a.created_at)}
                  {a.source_label ? ` · ${a.source_label}` : ""}
                  {slaBreached(a) && <span className="text-status-rose-text"> · SLA breached</span>}
                </span>
              </TableCell>
              <TableCell className={readOnly ? "max-sm:hidden" : undefined}>
                <Chip variant="bold" color={STATUS_CHIP[a.status] ?? "neutral"}>
                  {a.status}
                </Chip>
              </TableCell>
              {!readOnly && (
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
                      <Button
                        variant="secondary"
                        size="xs"
                        className="max-sm:min-h-8"
                        onClick={() => onQuickAction?.(a.id, "ack")}
                      >
                        Acknowledge
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      size="xs"
                      className="max-sm:min-h-8"
                      onClick={() => onQuickAction?.(a.id, "resolved")}
                    >
                      Resolve
                    </Button>
                  </span>
                </TableCell>
              )}
            </TableRow>
          )}
        </TableBody>
      </Table>
    </OverviewCard>
  );
}
