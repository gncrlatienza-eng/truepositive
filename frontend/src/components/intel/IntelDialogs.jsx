import { useEffect, useState } from "react";
import { linkIocToIncident } from "../../api/intel";
import { createWhitelistEntry } from "../../api/whitelist";
import { createRule } from "../../api/alerts";
import { listIncidents } from "../../api/incidents";
import { useToast } from "../common/Toast";
import { severityLabel } from "../../utils/severity";
import { STATUS_CHIP, STATUS_LABEL } from "../incidents/incidentMeta";
import { DateField } from "../reports/DateField";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Chip } from "@/components/base/badges/chip";
import { Input } from "@/components/base/input/input";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/base/modal/modal";
import { SearchField } from "@/components/base/search-field/search-field";
import { Select, SelectItem } from "@/components/base/select/select";
import { Textarea } from "@/components/base/textarea/textarea";

const BLOCK_REASONS = ["Malware C2", "Brute force source", "DGA", "Custom"];
const ALLOW_REASONS = ["Trusted vendor", "Internal service", "Testing", "Custom"];

// Block or allow an indicator: writes a real blocklist / allowlist entry.
export function BlockAllowDialog({ open, onClose, kind, ioc, onConfirmed }) {
  const isBlock = kind === "block";
  const [reason, setReason] = useState(BLOCK_REASONS[0]);
  const [notes, setNotes] = useState("");
  const [expiryOn, setExpiryOn] = useState(false);
  const [expiryDate, setExpiryDate] = useState("");
  const [saving, setSaving] = useState(false);
  const showToast = useToast();

  useEffect(() => {
    if (open) {
      setReason(isBlock ? BLOCK_REASONS[0] : ALLOW_REASONS[0]);
      setNotes("");
      setExpiryOn(false);
      setExpiryDate("");
    }
  }, [open, isBlock]);

  async function handleConfirm() {
    setSaving(true);
    try {
      await createWhitelistEntry({
        type: ioc.type,
        value: ioc.value,
        kind,
        reason: notes.trim() ? `${reason} — ${notes.trim()}` : reason,
        expires_at: expiryOn && expiryDate ? new Date(expiryDate).toISOString() : null,
      });
      showToast(`${ioc.value} added to the ${isBlock ? "blocklist" : "allowlist"}.`, "success");
      onConfirmed();
      onClose();
    } catch {
      showToast(`Could not ${isBlock ? "block" : "allow"} that indicator.`, "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal isOpen={open} onOpenChange={(o) => !o && onClose()} size="md" className="bui-scope">
      <ModalHeader
        title={`${isBlock ? "Block" : "Allow"} ${ioc?.value ?? ""}`}
        description={
          isBlock
            ? "Adds this indicator to the blocklist. Alerts that mention it are treated as confirmed threats."
            : "Adds this indicator to the allowlist, so it is excluded from future alerts."
        }
        closeLabel="Close"
      />
      <ModalBody>
        <div className="flex flex-col gap-4">
          <Select
            label="Reason"
            popoverClassName="bui-scope"
            selectedKey={reason}
            onSelectionChange={(key) => key && setReason(String(key))}
          >
            {(isBlock ? BLOCK_REASONS : ALLOW_REASONS).map((r) => (
              <SelectItem key={r} id={r}>
                {r}
              </SelectItem>
            ))}
          </Select>
          <Textarea label="Notes (optional)" rows={3} value={notes} onChange={setNotes} />
          <Checkbox isSelected={expiryOn} onChange={setExpiryOn}>
            {isBlock ? "Block" : "Allow"} only until a date
          </Checkbox>
          {expiryOn && <DateField label="Until" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} />}
        </div>
      </ModalBody>
      <ModalFooter>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button variant={isBlock ? "danger" : "primary"} disabled={saving} onClick={handleConfirm}>
          {saving ? "Saving…" : isBlock ? "Add to blocklist" : "Add to allowlist"}
        </Button>
      </ModalFooter>
    </Modal>
  );
}

const RULE_SEVERITIES = ["ok", "medium", "high", "critical"];

// A detection rule that fires when a log message contains the indicator.
export function CreateRuleDialog({ open, onClose, ioc, onConfirmed }) {
  const [name, setName] = useState("");
  const [severity, setSeverity] = useState("high");
  const [saving, setSaving] = useState(false);
  const showToast = useToast();

  useEffect(() => {
    if (open && ioc) setName(`Alert on traffic from ${ioc.value}`);
  }, [open, ioc]);

  async function handleConfirm() {
    setSaving(true);
    try {
      await createRule({
        name: name.trim() || `Alert on ${ioc.value}`,
        conditions: { message_contains: ioc.value },
        severity,
        enabled: true,
      });
      showToast(`Alert rule created for ${ioc.value}`, "success");
      onConfirmed();
      onClose();
    } catch {
      showToast("Could not create that rule.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal isOpen={open} onOpenChange={(o) => !o && onClose()} size="md" className="bui-scope">
      <ModalHeader
        title="Create alert rule"
        description={`Alerts when a log message contains ${ioc?.value ?? "this indicator"}.`}
        closeLabel="Close"
      />
      <ModalBody>
        <div className="flex flex-col gap-4">
          <Input label="Rule name" value={name} onChange={setName} />
          <Select
            label="Severity"
            popoverClassName="bui-scope"
            selectedKey={severity}
            onSelectionChange={(key) => key && setSeverity(String(key))}
          >
            {RULE_SEVERITIES.map((s) => (
              <SelectItem key={s} id={s}>
                {severityLabel(s)}
              </SelectItem>
            ))}
          </Select>
        </div>
      </ModalBody>
      <ModalFooter>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button disabled={saving} onClick={handleConfirm}>
          {saving ? "Creating…" : "Create rule"}
        </Button>
      </ModalFooter>
    </Modal>
  );
}

// Links every alert the indicator is really related to into one incident.
export function LinkIncidentDialog({ open, onClose, ioc, onConfirmed }) {
  const [q, setQ] = useState("");
  const [incidents, setIncidents] = useState([]);
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const showToast = useToast();

  useEffect(() => {
    if (!open) {
      setQ("");
      setSelected(null);
      return;
    }
    listIncidents({ q: q || undefined, limit: 20 })
      .then((r) => setIncidents(r.items))
      .catch(() => setIncidents([]));
  }, [open, q]);

  async function handleConfirm() {
    if (!selected) return;
    setSaving(true);
    try {
      const result = await linkIocToIncident(ioc.type, ioc.value, selected.id);
      showToast(
        `Linked ${result.alert_count > 0 ? `${result.alert_count} related alert(s)` : "indicator"} to "${selected.title}".`,
        "success",
      );
      onConfirmed();
      onClose();
    } catch {
      showToast("Could not link to that incident.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal isOpen={open} onOpenChange={(o) => !o && onClose()} size="md" className="bui-scope">
      <ModalHeader
        title="Link to incident"
        description={`Links every alert ${ioc?.value ?? "this indicator"} is related to.`}
        closeLabel="Close"
      />
      <ModalBody>
        <div className="flex flex-col gap-3">
          <SearchField aria-label="Search incidents" placeholder="Search incidents" value={q} onChange={setQ} />
          {incidents.length === 0 ? (
            <p className="m-0 text-body-regular text-text-tertiary">No incidents found.</p>
          ) : (
            <ul
              className="m-0 flex max-h-64 list-none flex-col gap-1 overflow-y-auto p-0"
              role="listbox"
              aria-label="Incidents"
            >
              {incidents.map((inc) => (
                <li key={inc.id} role="option" aria-selected={selected?.id === inc.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(inc)}
                    className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring ${
                      selected?.id === inc.id
                        ? "border-border-focus-ring bg-background-secondary-hover"
                        : "border-border-table bg-transparent hover:bg-background-secondary-hover"
                    }`}
                  >
                    <span className="min-w-0 flex-1 truncate text-body-regular text-text-primary">{inc.title}</span>
                    <Chip variant="bold" color={STATUS_CHIP[inc.status] ?? "neutral"}>
                      {STATUS_LABEL[inc.status] ?? inc.status}
                    </Chip>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </ModalBody>
      <ModalFooter>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button disabled={!selected || saving} onClick={handleConfirm}>
          {saving ? "Linking…" : "Link"}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
