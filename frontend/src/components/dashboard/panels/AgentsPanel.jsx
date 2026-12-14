import { Button } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import { cx } from "@/utils/cx";
import { formatTimestamp } from "../../../utils/format";
import { EmptyNote, PanelStack, Section } from "./PanelPrimitives";

const STATUS_CHIP = { connected: "lime", disconnected: "orange", pending: "neutral" };

// Backs the status strip's "Agents online X/Y" drill-down — GET
// /dashboard/panels/agents (Sprint 7), which enriches the plain agent list
// with real per-agent event/alert counts for the current window and the
// is_primary flag, instead of just connection status.
export default function AgentsPanel({ data, onSetPrimary }) {
  const agents = data?.agents || [];
  return (
    <PanelStack>
      <Section title={`${agents.length} agent${agents.length === 1 ? "" : "s"}`}>
        {agents.length === 0 ? (
          <EmptyNote>No agents deployed yet.</EmptyNote>
        ) : (
          <ul className="flex flex-col gap-2">
            {agents.map((a) => (
              <li
                key={a.id}
                className={cx(
                  "flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5",
                  a.is_primary ? "border-accent-400/60" : "border-border-table",
                )}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-body-medium text-text-primary">{a.name}</p>
                    {a.is_primary && (
                      <Chip variant="bold" color="cyan">
                        Primary
                      </Chip>
                    )}
                    {a.is_relay_child && (
                      <Chip variant="bold" color="neutral">
                        Relay child
                      </Chip>
                    )}
                  </div>
                  <p className="text-body-2-regular text-text-tertiary">
                    {a.hostname || "not registered yet"}
                    {a.last_seen_at ? ` · last seen ${formatTimestamp(a.last_seen_at)}` : ""}
                  </p>
                  <p className="text-body-2-regular text-text-tertiary">
                    {a.event_count.toLocaleString()} event{a.event_count === 1 ? "" : "s"} ·{" "}
                    {a.alert_count.toLocaleString()} alert{a.alert_count === 1 ? "" : "s"} this window
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <Chip variant="bold" color={STATUS_CHIP[a.status] ?? "neutral"}>
                    {a.status}
                  </Chip>
                  {!a.is_primary && !a.is_relay_child && onSetPrimary && (
                    <Button variant="secondary" size="xs" onClick={() => onSetPrimary(a.id)}>
                      Mark as primary
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </PanelStack>
  );
}
