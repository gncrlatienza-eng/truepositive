import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Laptop } from "lucide-react";
import { Section, TextBlock } from "../common/DrawerParts";
import { formatTimestamp } from "../../utils/format";
import { severityLabel } from "../../utils/severity";
import { mitreTechniqueHelp, STATUS_HELP } from "../../data/mitreGlossary";
import { useAuth } from "../../context/AuthContext";
import { useScope } from "../../context/ScopeContext";
import { useToast } from "../common/Toast";
import {
  addNote,
  linkAlert,
  listHistory,
  listIncidentAlerts,
  listNotes,
  unlinkAlert,
  updateIncident,
} from "../../api/incidents";
import { listAlerts, listRules } from "../../api/alerts";
import { getLog } from "../../api/logs";
import { LogIntelPanel } from "../logs/LogIntelPanel";
import { SEVERITY_CHIP } from "../overview/OverviewCard";
import IncidentActionDialog from "./IncidentActionDialog";
import { CLOSED_STATUSES, HISTORY_ICON, STATUS_CHIP, STATUS_LABEL, riskBand, slaText } from "./incidentMeta";
import { Button } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import { Drawer, DrawerBody, DrawerHeader } from "@/components/base/drawer/drawer";
import { Select, SelectItem } from "@/components/base/select/select";
import { Textarea } from "@/components/base/textarea/textarea";

// The incident window, opened from the Incidents page. One primary action
// follows the incident's status (escalate it, resolve it, or reopen it); the
// rest is one click away.
export default function IncidentDetailModal({ open, onClose, incident, onUpdate }) {
  const { user } = useAuth();
  const { agents, setScope } = useScope();
  const navigate = useNavigate();
  const showToast = useToast();

  const [alerts, setAlerts] = useState([]);
  const [notes, setNotes] = useState([]);
  const [history, setHistory] = useState([]);
  const [noteBody, setNoteBody] = useState("");
  const [addingNote, setAddingNote] = useState(false);
  const [showIntel, setShowIntel] = useState(false);

  // Aggregated view across every linked alert's own source log: the
  // "synthesized picture" an incident is supposed to be, not just a flat list
  // of alert titles. rulesById backs the MITRE technique rollup; alertLogs
  // backs the device rollup, the per-alert message preview and the combined
  // threat-intel panel.
  const [rulesById, setRulesById] = useState({});
  const [alertLogs, setAlertLogs] = useState({});

  // Unlinked alerts for the link picker
  const [availableAlerts, setAvailableAlerts] = useState([]);
  const [linkingAlert, setLinkingAlert] = useState(false);
  const [selectedAlertId, setSelectedAlertId] = useState("");

  const [action, setAction] = useState(null); // status key for IncidentActionDialog

  function reload() {
    if (!incident) return;
    listIncidentAlerts(incident.id)
      .then((items) => {
        setAlerts(items);
        const withLogs = items.filter((a) => a.log_id != null);
        return Promise.all(
          withLogs.map((a) =>
            getLog(a.log_id)
              .then((log) => [a.id, log])
              .catch(() => null),
          ),
        );
      })
      .then((pairs) => setAlertLogs(Object.fromEntries((pairs || []).filter(Boolean))))
      .catch(() => {});
    listNotes(incident.id)
      .then(setNotes)
      .catch(() => {});
    listHistory(incident.id)
      .then(setHistory)
      .catch(() => {});
  }

  useEffect(() => {
    setShowIntel(false);
    if (open && incident) {
      reload();
      listRules()
        .then((rules) => setRulesById(Object.fromEntries(rules.map((r) => [r.id, r]))))
        .catch(() => {});
      listAlerts({ limit: 200 })
        .then((data) => setAvailableAlerts(data.items.filter((a) => !a.incident_id)))
        .catch(() => {});
    } else {
      setAlerts([]);
      setNotes([]);
      setHistory([]);
      setNoteBody("");
      setAlertLogs({});
    }
    // Keyed on incident?.id, not the incident object: onUpdate (in
    // IncidentsPage) replaces incident with a new object of the same id on
    // every note/link/status change, and reload() already re-fetches after
    // those actions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, incident?.id]);

  if (!incident) return null;

  const isMine = incident.assignee_id === user?.id;
  const closed = CLOSED_STATUSES.has(incident.status);
  const band = riskBand(incident.risk_score);
  const sla = slaText(incident);

  const logList = Object.values(alertLogs);
  const deviceIds = [...new Set(logList.map((l) => l.agent_id).filter(Boolean))];
  const devices = deviceIds.map((id) => agents.find((a) => a.id === id)).filter(Boolean);
  const techniques = [
    ...new Set(alerts.map((a) => a.rule_id && rulesById[a.rule_id]?.mitre_technique).filter(Boolean)),
  ];
  const combinedLogText = logList.map((l) => l.message).join("\n");
  const facts = [
    `Created ${formatTimestamp(incident.created_at)}`,
    isMine ? "Assigned to you" : incident.assignee_id ? "Assigned" : "Unassigned",
  ];

  function handleViewDeviceLogs(agentId) {
    setScope({ mode: "agent", agentId });
    onClose();
    navigate("/app/logs");
  }

  async function handleAddNote() {
    if (!noteBody.trim()) return;
    setAddingNote(true);
    try {
      await addNote(incident.id, { body: noteBody.trim() });
      setNoteBody("");
      await reload();
    } catch {
      showToast("Could not add note.", "error");
    } finally {
      setAddingNote(false);
    }
  }

  async function handleLinkAlert() {
    if (!selectedAlertId) return;
    setLinkingAlert(true);
    try {
      const updated = await linkAlert(incident.id, selectedAlertId);
      onUpdate(updated);
      setSelectedAlertId("");
      await reload();
      setAvailableAlerts((prev) => prev.filter((a) => a.id !== selectedAlertId));
    } catch {
      showToast("Could not link that alert.", "error");
    } finally {
      setLinkingAlert(false);
    }
  }

  async function handleUnlinkAlert(alertId) {
    try {
      const updated = await unlinkAlert(incident.id, alertId);
      onUpdate(updated);
      await reload();
      listAlerts({ limit: 200 })
        .then((data) => setAvailableAlerts(data.items.filter((a) => !a.incident_id)))
        .catch(() => {});
    } catch {
      showToast("Could not unlink that alert.", "error");
    }
  }

  async function handleStatusUpdate(newStatus, note) {
    try {
      const updated = await updateIncident(incident.id, { status: newStatus });
      if (note?.trim()) {
        await addNote(incident.id, { body: note.trim() });
      }
      onUpdate(updated);
      reload();
    } catch {
      showToast("Could not update incident.", "error");
    }
  }

  async function handleReassign(assigneeId) {
    try {
      const updated = await updateIncident(incident.id, { assignee_id: assigneeId });
      onUpdate(updated);
      reload();
    } catch {
      showToast("Could not reassign incident.", "error");
    }
  }

  return (
    <>
      <Drawer
        isOpen={open}
        onOpenChange={(o) => !o && onClose()}
        placement="end"
        size="lg"
        className="bui-scope"
        aria-label={incident.title}
      >
        <DrawerHeader title={incident.title} closeLabel="Close incident" />
        <DrawerBody>
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span title={STATUS_HELP[incident.status]}>
                <Chip variant="bold" color={STATUS_CHIP[incident.status] ?? "neutral"}>
                  {STATUS_LABEL[incident.status] ?? incident.status}
                </Chip>
              </span>
              <Chip variant="bold" color={band.chip}>
                Risk {incident.risk_score} · {band.label}
              </Chip>
              {sla && (
                <span
                  className={`text-body-2-medium ${incident.sla_breached ? "text-status-rose-text" : "text-text-secondary"}`}
                >
                  {sla}
                </span>
              )}
            </div>
            <p className="m-0 text-body-2-regular text-text-tertiary">{facts.join(" · ")}</p>

            {incident.description && (
              <TextBlock copyValue={incident.description} copyLabel="Copy description">
                {incident.description}
              </TextBlock>
            )}

            <div className="flex flex-wrap gap-2">
              {closed ? (
                <Button onClick={() => handleStatusUpdate("open", null)}>Reopen</Button>
              ) : incident.status === "open" ? (
                <Button onClick={() => setAction("investigating")}>Escalate</Button>
              ) : (
                <Button onClick={() => setAction("resolved")}>Resolve</Button>
              )}
              {!closed && incident.status === "open" && (
                <Button variant="secondary" onClick={() => setAction("resolved")}>
                  Resolve
                </Button>
              )}
              {!closed && (
                <Button variant="secondary" onClick={() => setAction("false_positive")}>
                  False positive
                </Button>
              )}
              <Button variant="secondary" onClick={() => handleReassign(isMine ? null : user?.id)}>
                {isMine ? "Unassign" : "Assign to me"}
              </Button>
            </div>

            <div className="flex flex-col">
              <Section title="Linked alerts" count={alerts.length} defaultOpen={alerts.length > 0}>
                <div className="flex flex-col gap-3">
                  {alerts.length === 0 ? (
                    <p className="m-0 text-body-regular text-text-tertiary">No alerts linked yet.</p>
                  ) : (
                    <ul className="m-0 flex list-none flex-col gap-2 p-0">
                      {alerts.map((a) => (
                        <li
                          key={a.id}
                          className="flex flex-col gap-1.5 rounded-xl border border-border-table bg-background-primary-default px-3 py-2.5"
                        >
                          <div className="flex items-center gap-2">
                            <Chip variant="bold" color={SEVERITY_CHIP[a.severity] ?? "neutral"}>
                              {severityLabel(a.severity)}
                            </Chip>
                            <span className="min-w-0 flex-1 truncate text-body-regular text-text-primary">
                              {a.title}
                            </span>
                            <Button variant="secondary" size="small" onClick={() => handleUnlinkAlert(a.id)}>
                              Unlink
                            </Button>
                          </div>
                          <span className="text-body-2-regular text-text-tertiary">
                            {formatTimestamp(a.created_at)}
                            {alertLogs[a.id] ? ` · ${alertLogs[a.id].message}` : ""}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="flex gap-2">
                    <Select
                      aria-label="Alert to link"
                      className="min-w-0 flex-1"
                      popoverClassName="bui-scope"
                      placeholder="Select an alert to link"
                      selectedKey={selectedAlertId || null}
                      onSelectionChange={(key) => setSelectedAlertId(key ? String(key) : "")}
                    >
                      {availableAlerts.map((a) => (
                        <SelectItem key={a.id} id={a.id}>
                          {`[${severityLabel(a.severity)}] ${a.title}`}
                        </SelectItem>
                      ))}
                    </Select>
                    <Button disabled={!selectedAlertId || linkingAlert} onClick={handleLinkAlert}>
                      {linkingAlert ? "Linking…" : "Link"}
                    </Button>
                  </div>
                </div>
              </Section>

              <Section title="Timeline" count={history.length} defaultOpen>
                {history.length === 0 ? (
                  <p className="m-0 text-body-regular text-text-tertiary">No history yet.</p>
                ) : (
                  <ol className="m-0 flex list-none flex-col p-0">
                    {history.map((h, i) => {
                      const Icon = HISTORY_ICON[h.kind];
                      return (
                        <li key={h.id} className="relative flex gap-3 pb-3 last:pb-0">
                          {i < history.length - 1 && (
                            <span aria-hidden="true" className="absolute top-6 bottom-0 left-3 w-px bg-border-table" />
                          )}
                          <span className="z-10 flex size-6 shrink-0 items-center justify-center rounded-full border border-border-table bg-background-secondary-default text-text-secondary">
                            {Icon && <Icon size={12} strokeWidth={1.8} aria-hidden="true" />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-body-regular text-text-primary">
                              {h.kind.replace(/_/g, " ")}
                              {h.detail && <span className="text-text-secondary"> — {h.detail}</span>}
                            </div>
                            <div className="text-body-2-regular text-text-tertiary">
                              {formatTimestamp(h.created_at)}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </Section>

              <Section title="Notes" count={notes.length}>
                <div className="flex flex-col gap-3">
                  {notes.length === 0 ? (
                    <p className="m-0 text-body-regular text-text-tertiary">No notes yet.</p>
                  ) : (
                    <ul className="m-0 flex list-none flex-col gap-2 p-0">
                      {notes.map((n) => (
                        <li
                          key={n.id}
                          className="rounded-xl border border-border-table bg-background-primary-default px-3 py-2.5"
                        >
                          <div className="text-body-2-regular text-text-tertiary">{formatTimestamp(n.created_at)}</div>
                          <div className="text-body-regular whitespace-pre-wrap text-text-primary">{n.body}</div>
                        </li>
                      ))}
                    </ul>
                  )}
                  <Textarea
                    aria-label="New note"
                    placeholder="Add a note"
                    rows={3}
                    value={noteBody}
                    onChange={setNoteBody}
                  />
                  <Button className="self-end" disabled={!noteBody.trim() || addingNote} onClick={handleAddNote}>
                    {addingNote ? "Adding…" : "Add note"}
                  </Button>
                </div>
              </Section>

              <Section title="Details">
                <dl className="m-0 grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-body-regular">
                  <dt className="text-text-tertiary">Updated</dt>
                  <dd className="m-0 text-text-primary">{formatTimestamp(incident.updated_at)}</dd>
                  <dt className="text-text-tertiary">MITRE techniques</dt>
                  <dd className="m-0 text-text-primary">
                    {techniques.length > 0 ? (
                      <ul className="m-0 flex list-none flex-col gap-1 p-0">
                        {techniques.map((t) => (
                          <li key={t}>
                            {t} <span className="text-text-secondary">— {mitreTechniqueHelp(t)}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      "—"
                    )}
                  </dd>
                  <dt className="text-text-tertiary">Devices</dt>
                  <dd className="m-0 flex flex-wrap gap-2">
                    {devices.length > 0
                      ? devices.map((d) => (
                          <Button
                            key={d.id}
                            variant="secondary"
                            size="small"
                            leadingIcon={Laptop}
                            onClick={() => handleViewDeviceLogs(d.id)}
                          >
                            {d.name}
                          </Button>
                        ))
                      : "—"}
                  </dd>
                </dl>
              </Section>

              {combinedLogText && (
                <Section title="Threat intel across linked alerts" onToggle={setShowIntel}>
                  <LogIntelPanel open={open && showIntel} text={combinedLogText} />
                </Section>
              )}
            </div>
          </div>
        </DrawerBody>
      </Drawer>

      <IncidentActionDialog
        action={action}
        onClose={() => setAction(null)}
        onConfirm={(status, note) => {
          setAction(null);
          handleStatusUpdate(status, note);
        }}
      />
    </>
  );
}
