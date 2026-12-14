import { useEffect, useState } from "react";
import { Chip } from "@/components/base/badges/chip";
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from "@/components/base/table/table";
import { getAgentsPanel } from "../../api/dashboard";
import { useScope } from "../../context/ScopeContext";
import { OverviewCard } from "./OverviewCard";

const STATUS_CHIP = { connected: "lime", disconnected: "orange", pending: "neutral" };
const REFRESH_MS = 30_000;

// Which device is the problem: alerts and events per agent in the selected
// window, most alerts first. A row scopes the whole Overview to that
// device (the same scope switch the device links elsewhere use).
export function TopDevicesCard({ timeWindow, note }) {
  const { setScope } = useScope();
  const [agents, setAgents] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      getAgentsPanel(timeWindow)
        .then((data) => !cancelled && setAgents(data?.agents ?? []))
        .catch(() => !cancelled && setAgents((prev) => prev ?? []));
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [timeWindow]);

  const rows = [...(agents ?? [])].sort((a, b) => b.alert_count - a.alert_count || b.event_count - a.event_count);

  return (
    <OverviewCard title="Top devices" note={note} className="h-full">
      <Table
        aria-label="Devices by alert count"
        size="sm"
        className="tp-quiet-table"
        onRowAction={(key) => setScope({ mode: "agent", agentId: key })}
      >
        <TableHeader>
          <TableColumn id="device" isRowHeader>
            Device
          </TableColumn>
          <TableColumn id="alerts">Alerts</TableColumn>
          <TableColumn id="events">Events</TableColumn>
        </TableHeader>
        <TableBody
          items={rows}
          renderEmptyState={() => (
            <p className="py-6 text-center text-body-regular text-text-tertiary">
              {agents === null ? "Loading devices…" : "No devices yet."}
            </p>
          )}
        >
          {(a) => (
            <TableRow id={a.id} className="cursor-pointer hover:bg-background-secondary-hover">
              <TableCell>
                <span className="flex items-center gap-2">
                  <span className="truncate text-text-primary">{a.name}</span>
                  <Chip variant="bold" color={STATUS_CHIP[a.status] ?? "neutral"} className="shrink-0">
                    {a.status}
                  </Chip>
                </span>
                <span className="block truncate text-text-tertiary">{a.hostname || "not registered yet"}</span>
              </TableCell>
              <TableCell>
                <span className="text-text-primary tabular-nums">{a.alert_count.toLocaleString()}</span>
              </TableCell>
              <TableCell>
                <span className="text-text-secondary tabular-nums">{a.event_count.toLocaleString()}</span>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </OverviewCard>
  );
}
