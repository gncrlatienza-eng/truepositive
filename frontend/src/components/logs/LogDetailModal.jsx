import { useEffect, useState } from "react";
import { Clock, Laptop, Server } from "lucide-react";
import { Section, TextBlock } from "../common/DrawerParts";
import { EventGuide } from "../common/EventGuide";
import { LogIntelPanel } from "./LogIntelPanel";
import { getEventGuide } from "../../data/eventGuides";
import { listAlerts, createAlert } from "../../api/alerts";
import { STATUS_LABEL } from "../alerts/alertMeta";
import { SEVERITY_CHIP, STATUS_CHIP } from "../overview/OverviewCard";
import { formatTimestamp } from "../../utils/format";
import { severityLabel } from "../../utils/severity";
import { useScope } from "../../context/ScopeContext";
import { useToast } from "../common/Toast";
import { Button } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import { Drawer, DrawerBody, DrawerHeader } from "@/components/base/drawer/drawer";
import { Input } from "@/components/base/input/input";
import { Select, SelectItem } from "@/components/base/select/select";

const WINDOW_MINUTES = 15;
const SEVERITIES = ["critical", "high", "medium", "ok"];

// The log window, opened from the Logs page. The job here: understand one
// event and decide whether to escalate it, so the one primary action is
// "Create alert from this log"; the rest is one click away.
export default function LogDetailModal({ open, onClose, log, sourceName, onFilterBySource, onFilterByWindow }) {
  const [showIntel, setShowIntel] = useState(false);
  const [triggeredAlerts, setTriggeredAlerts] = useState([]);
  const { agents, setScope } = useScope();
  const showToast = useToast();

  const [showCreateAlert, setShowCreateAlert] = useState(false);
  const [alertTitle, setAlertTitle] = useState("");
  const [alertSeverity, setAlertSeverity] = useState("medium");
  const [creatingAlert, setCreatingAlert] = useState(false);

  useEffect(() => {
    setTriggeredAlerts([]);
    setShowIntel(false);
    setShowCreateAlert(false);
    if (open && log?.id) {
      listAlerts({ log_id: log.id })
        .then((data) => setTriggeredAlerts(data.items))
        .catch(() => {});
    }
    if (open && log) {
      setAlertTitle(log.event_type || "Escalated log");
      setAlertSeverity(log.severity || "medium");
    }
    // Keyed on log?.id, not the log object: a new object reference for the
    // same log must not refetch (same reasoning as IncidentDetailModal).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, log?.id]);

  if (!log) return null;

  const device = log.agent_id ? agents.find((a) => a.id === log.agent_id) : null;
  const rawEntries = log.raw && typeof log.raw === "object" ? Object.entries(log.raw) : [];
  const rawText = rawEntries.length > 0 ? JSON.stringify(log.raw, null, 2) : null;
  // One quiet facts line instead of a five-field grid.
  const facts = [formatTimestamp(log.timestamp), sourceName || log.source_id, device?.name].filter(Boolean);

  function handleViewDevice() {
    if (!log.agent_id) return;
    setScope({ mode: "agent", agentId: log.agent_id });
    onClose();
  }

  function handleViewSource() {
    if (!log.source_id || !onFilterBySource) return;
    onFilterBySource(log.source_id);
    onClose();
  }

  function handleViewWindow() {
    if (!onFilterByWindow) return;
    onFilterByWindow(log.timestamp, WINDOW_MINUTES);
    onClose();
  }

  async function handleCreateAlert() {
    if (!alertTitle.trim()) return;
    setCreatingAlert(true);
    try {
      await createAlert({
        title: alertTitle.trim(),
        description: log.message,
        severity: alertSeverity,
        log_id: log.id,
      });
      setShowCreateAlert(false);
      showToast("Alert created from this log.", "success");
      listAlerts({ log_id: log.id })
        .then((data) => setTriggeredAlerts(data.items))
        .catch(() => {});
    } catch {
      showToast("Could not create an alert from this log.", "error");
    } finally {
      setCreatingAlert(false);
    }
  }

  return (
    <Drawer
      isOpen={open}
      onOpenChange={(o) => !o && onClose()}
      placement="end"
      size="lg"
      className="bui-scope"
      aria-label={log.event_type || "Log detail"}
    >
      <DrawerHeader title={log.event_type || "Log detail"} closeLabel="Close log" />
      <DrawerBody>
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Chip variant="bold" color={SEVERITY_CHIP[log.severity] ?? "neutral"}>
              {severityLabel(log.severity)}
            </Chip>
          </div>
          <p className="m-0 text-body-2-regular text-text-tertiary">{facts.join(" · ")}</p>

          <TextBlock copyValue={log.message} copyLabel="Copy message" mono>
            <span className="block max-h-[220px] overflow-y-auto">{log.message}</span>
          </TextBlock>

          {triggeredAlerts.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <span className="text-body-medium text-text-secondary">
                {triggeredAlerts.length === 1 ? "Triggered alert" : `${triggeredAlerts.length} triggered alerts`}
              </span>
              <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
                {triggeredAlerts.map((a) => (
                  <li
                    key={a.id}
                    className="flex items-center gap-2 rounded-xl border border-border-table bg-background-primary-default px-3 py-2"
                  >
                    <Chip variant="bold" color={SEVERITY_CHIP[a.severity] ?? "neutral"}>
                      {severityLabel(a.severity)}
                    </Chip>
                    <span className="min-w-0 flex-1 truncate text-body-regular text-text-primary">{a.title}</span>
                    <Chip variant="bold" color={STATUS_CHIP[a.status] ?? "neutral"}>
                      {STATUS_LABEL[a.status] ?? a.status}
                    </Chip>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* A log that didn't trip any rule but still looks worth a second
              look can be raised into a real alert from here. */}
          {!showCreateAlert ? (
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setShowCreateAlert(true)}>Create alert from this log</Button>
              {log.agent_id && (
                <Button variant="secondary" leadingIcon={Laptop} onClick={handleViewDevice}>
                  This device&apos;s logs
                </Button>
              )}
              {log.source_id && onFilterBySource && (
                <Button variant="secondary" leadingIcon={Server} onClick={handleViewSource}>
                  This source&apos;s logs
                </Button>
              )}
              {onFilterByWindow && (
                <Button variant="secondary" leadingIcon={Clock} onClick={handleViewWindow}>
                  ±{WINDOW_MINUTES}m window
                </Button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-3 rounded-xl border border-border-table bg-background-primary-default p-4">
              <span className="text-body-medium text-text-primary">Create alert from this log</span>
              <Input label="Title" value={alertTitle} onChange={setAlertTitle} />
              <Select
                label="Severity"
                popoverClassName="bui-scope"
                selectedKey={alertSeverity}
                onSelectionChange={(key) => key && setAlertSeverity(String(key))}
              >
                {SEVERITIES.map((s) => (
                  <SelectItem key={s} id={s}>
                    {severityLabel(s)}
                  </SelectItem>
                ))}
              </Select>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setShowCreateAlert(false)}>
                  Cancel
                </Button>
                <Button disabled={!alertTitle.trim() || creatingAlert} onClick={handleCreateAlert}>
                  {creatingAlert ? "Creating…" : "Create alert"}
                </Button>
              </div>
            </div>
          )}

          <div className="flex flex-col">
            {getEventGuide(log.event_type) && (
              <Section title="About this event">
                <EventGuide eventType={log.event_type} />
              </Section>
            )}

            {rawText && (
              <Section title="Raw data">
                <TextBlock copyValue={rawText} copyLabel="Copy raw JSON" mono>
                  <span className="block max-h-[200px] overflow-y-auto break-all">{rawText}</span>
                </TextBlock>
              </Section>
            )}

            <Section title="Threat intel enrichment" onToggle={setShowIntel}>
              <LogIntelPanel open={open && showIntel} text={log.message} />
            </Section>
          </div>
        </div>
      </DrawerBody>
    </Drawer>
  );
}
