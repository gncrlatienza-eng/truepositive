import { useEffect, useState } from "react";
import { Laptop, ListFilter } from "lucide-react";
import { severityLabel } from "../../utils/severity";
import { CopyButton } from "../common/CopyButton";
import { EventGuide } from "../common/EventGuide";
import { LogIntelPanel } from "../logs/LogIntelPanel";
import { getLog } from "../../api/logs";
import { mitreTechniqueHelp } from "../../data/mitreGlossary";
import { formatTimestamp } from "../../utils/format";
import { useAuth } from "../../context/AuthContext";
import { useScope } from "../../context/ScopeContext";
import { useToast } from "../common/Toast";
import { listIncidents, linkAlert, createIncident } from "../../api/incidents";
import { NEXT_LABEL, NEXT_STATUS, STATUS_LABEL } from "./alertMeta";
import { SEVERITY_CHIP, STATUS_CHIP } from "../overview/OverviewCard";
import { Button } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import { Drawer, DrawerBody, DrawerHeader } from "@/components/base/drawer/drawer";
import { Select, SelectItem } from "@/components/base/select/select";

// A collapsed section: secondary facts stay one click away instead of all
// competing for attention at once.
function Section({ title, onToggle, children }) {
  return (
    <details className="group border-t border-border-table py-3" onToggle={(e) => onToggle?.(e.currentTarget.open)}>
      <summary className="cursor-pointer list-none text-body-medium text-text-secondary outline-none marker:hidden hover:text-text-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring">
        {title}
      </summary>
      <div className="pt-3">{children}</div>
    </details>
  );
}

function TextBlock({ children, copyValue, copyLabel, mono }) {
  return (
    <div className="relative rounded-xl border border-border-table bg-background-primary-default p-3 pr-10">
      <div
        className={mono ? "font-mono text-body-2-regular whitespace-pre-wrap" : "text-body-regular whitespace-pre-wrap"}
      >
        {children}
      </div>
      <div className="absolute top-2 right-2">
        <CopyButton value={copyValue} label={copyLabel} />
      </div>
    </div>
  );
}

// The alert window, opened from the Alerts page and from the Overview's
// "Needs attention" list. Props are unchanged so both callers keep working.
export default function AlertDetailModal({
  open,
  onClose,
  alert,
  ruleName,
  eventType,
  mitreTechnique,
  onUpdate,
  onFilterByRule,
}) {
  const { user } = useAuth();
  const { agents, setScope } = useScope();
  const showToast = useToast();
  const [sourceLog, setSourceLog] = useState(null);
  const [showIntel, setShowIntel] = useState(false);

  // Link-to-incident picker state
  const [showLinkPicker, setShowLinkPicker] = useState(false);
  const [openIncidents, setOpenIncidents] = useState([]);
  const [selectedIncidentId, setSelectedIncidentId] = useState("");
  const [linking, setLinking] = useState(false);

  // Traceability: the alert already carries the id of the log that
  // triggered it (Alert.log_id, set at ingestion time) — fetch it fresh
  // per-alert rather than trusting a prop the caller might not have, since
  // AlertsPage only ever has the alert list's own fields, not the log.
  useEffect(() => {
    setSourceLog(null);
    setShowLinkPicker(false);
    setSelectedIncidentId("");
    setShowIntel(false);
    if (open && alert?.log_id) {
      getLog(alert.log_id)
        .then(setSourceLog)
        .catch(() => {});
    }
    if (open && !alert?.incident_id) {
      // Pre-load open/investigating incidents for the link picker.
      Promise.all([
        listIncidents({ status: "open", limit: 100 }),
        listIncidents({ status: "investigating", limit: 100 }),
      ])
        .then(([openData, invData]) => {
          setOpenIncidents([...openData.items, ...invData.items]);
        })
        .catch(() => {});
    }
  }, [open, alert?.log_id, alert?.incident_id]);

  if (!alert) return null;

  const isMine = alert.assignee_id === user?.id;
  const nextStatus = NEXT_STATUS[alert.status];
  const device = sourceLog?.agent_id ? agents.find((a) => a.id === sourceLog.agent_id) : null;
  const rawEntries = sourceLog?.raw && typeof sourceLog.raw === "object" ? Object.entries(sourceLog.raw) : [];
  const rawText = rawEntries.length > 0 ? JSON.stringify(sourceLog.raw, null, 2) : null;
  // One quiet facts line instead of a nine-field grid.
  const facts = [ruleName, device?.name, formatTimestamp(alert.created_at)].filter(Boolean);

  function handleViewDeviceAlerts() {
    if (!device) return;
    setScope({ mode: "agent", agentId: device.id });
    onClose();
  }

  function handleViewRuleAlerts() {
    if (!alert.rule_id || !onFilterByRule) return;
    onFilterByRule(alert.rule_id);
    onClose();
  }

  async function handleLinkToExisting() {
    if (!selectedIncidentId) return;
    setLinking(true);
    try {
      await linkAlert(selectedIncidentId, alert.id);
      showToast("Alert linked to incident.", "success");
      setShowLinkPicker(false);
      onClose();
    } catch {
      showToast("Could not link alert to incident.", "error");
    } finally {
      setLinking(false);
    }
  }

  async function handleCreateIncident() {
    setLinking(true);
    try {
      const inc = await createIncident({ title: alert.title, severity: alert.severity });
      await linkAlert(inc.id, alert.id);
      showToast("Incident created and alert linked.", "success");
      setShowLinkPicker(false);
      onClose();
    } catch {
      showToast("Could not create incident.", "error");
    } finally {
      setLinking(false);
    }
  }

  return (
    <Drawer
      isOpen={open}
      onOpenChange={(o) => !o && onClose()}
      placement="end"
      size="lg"
      className="bui-scope"
      aria-label={alert.title}
    >
      <DrawerHeader title={alert.title} closeLabel="Close alert" />
      <DrawerBody>
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Chip variant="bold" color={SEVERITY_CHIP[alert.severity] ?? "neutral"}>
              {severityLabel(alert.severity)}
            </Chip>
            <Chip variant="bold" color={STATUS_CHIP[alert.status] ?? "neutral"}>
              {STATUS_LABEL[alert.status] ?? alert.status}
            </Chip>
            {alert.incident_id && <span className="text-body-2-regular text-text-tertiary">Linked to an incident</span>}
          </div>
          <p className="m-0 text-body-2-regular text-text-tertiary">{facts.join(" · ")}</p>

          {alert.description && (
            <TextBlock copyValue={alert.description} copyLabel="Copy description">
              {alert.description}
            </TextBlock>
          )}

          {sourceLog && (
            <div className="flex flex-col gap-1.5">
              <span className="text-body-medium text-text-secondary">Source log</span>
              <TextBlock copyValue={sourceLog.message} copyLabel="Copy message" mono>
                <span className="block font-sans text-text-tertiary">
                  {formatTimestamp(sourceLog.timestamp)} · {sourceLog.event_type}
                </span>
                {sourceLog.message}
              </TextBlock>
            </div>
          )}

          {/* One primary action: the next step. Resolve is offered separately
              only where it isn't already the next step. */}
          <div className="flex flex-wrap gap-2">
            {nextStatus && <Button onClick={() => onUpdate({ status: nextStatus })}>{NEXT_LABEL[alert.status]}</Button>}
            {(alert.status === "open" || alert.status === "ack") && (
              <Button variant="secondary" onClick={() => onUpdate({ status: "resolved" })}>
                Resolve
              </Button>
            )}
            {alert.status === "resolved" && <Button onClick={() => onUpdate({ status: "open" })}>Reopen</Button>}
            <Button variant="secondary" onClick={() => onUpdate({ assignee_id: isMine ? null : user?.id })}>
              {isMine ? "Unassign" : "Assign to me"}
            </Button>
            {!alert.incident_id && (
              <Button variant="secondary" onClick={() => setShowLinkPicker((v) => !v)}>
                {showLinkPicker ? "Cancel link" : "Link to incident"}
              </Button>
            )}
          </div>

          {showLinkPicker && !alert.incident_id && (
            <div className="flex flex-col gap-3 rounded-xl border border-border-table bg-background-primary-default p-4">
              <span className="text-body-medium text-text-primary">Link to incident</span>
              <div className="flex gap-2">
                <Select
                  aria-label="Existing incident"
                  className="min-w-0 flex-1"
                  popoverClassName="bui-scope"
                  placeholder="Select an existing incident"
                  selectedKey={selectedIncidentId || null}
                  onSelectionChange={(key) => setSelectedIncidentId(key ? String(key) : "")}
                >
                  {openIncidents.map((inc) => (
                    <SelectItem key={inc.id} id={inc.id}>
                      {`[${inc.status}] ${inc.title}`}
                    </SelectItem>
                  ))}
                </Select>
                <Button size="small" disabled={!selectedIncidentId || linking} onClick={handleLinkToExisting}>
                  {linking ? "Linking…" : "Link"}
                </Button>
              </div>
              <Button variant="secondary" size="small" disabled={linking} onClick={handleCreateIncident}>
                {linking ? "Creating…" : "New incident from this alert"}
              </Button>
            </div>
          )}

          <div className="flex flex-col">
            {(device || (alert.rule_id && onFilterByRule)) && (
              <div className="flex flex-wrap gap-2 pb-3">
                {device && (
                  <Button variant="secondary" size="small" leadingIcon={Laptop} onClick={handleViewDeviceAlerts}>
                    This device&apos;s alerts
                  </Button>
                )}
                {alert.rule_id && onFilterByRule && (
                  <Button variant="secondary" size="small" leadingIcon={ListFilter} onClick={handleViewRuleAlerts}>
                    All alerts from this rule
                  </Button>
                )}
              </div>
            )}

            <Section title="Details">
              <dl className="m-0 grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-body-regular">
                <dt className="text-text-tertiary">MITRE technique</dt>
                <dd className="m-0 text-text-primary">
                  {mitreTechnique ? `${mitreTechnique} — ${mitreTechniqueHelp(mitreTechnique)}` : "—"}
                </dd>
                <dt className="text-text-tertiary">Assignee</dt>
                <dd className="m-0 text-text-primary">
                  {isMine ? "You" : alert.assignee_id ? "Assigned" : "Unassigned"}
                </dd>
                <dt className="text-text-tertiary">Updated</dt>
                <dd className="m-0 text-text-primary">{formatTimestamp(alert.updated_at)}</dd>
              </dl>
            </Section>

            {eventType && (
              <Section title="About this event">
                <EventGuide eventType={eventType} />
              </Section>
            )}

            {rawText && (
              <Section title="Raw data">
                <TextBlock copyValue={rawText} copyLabel="Copy raw JSON" mono>
                  <span className="block max-h-[200px] overflow-y-auto break-all">{rawText}</span>
                </TextBlock>
              </Section>
            )}

            {sourceLog && (
              <Section title="Threat intel enrichment" onToggle={setShowIntel}>
                <LogIntelPanel open={open && showIntel} text={sourceLog.message} />
              </Section>
            )}
          </div>
        </div>
      </DrawerBody>
    </Drawer>
  );
}
