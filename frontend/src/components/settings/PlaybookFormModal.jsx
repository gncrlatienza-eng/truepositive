import { useEffect, useState } from "react";
import { createPlaybook, updatePlaybook } from "../../api/playbooks";
import { Button } from "../common/Button";
import { Checkbox, FieldLabel, Select, TextInput } from "../common/Input";
import Modal from "../common/Modal";

const EMPTY = {
  name: "",
  description: "",
  event_type: "",
  min_severity: "",
  block_ip: false,
  disable_account: false,
  slack_notify: false,
  auto_create_incident: false,
  enabled: true,
};

// Mirrors RuleFormModal's pattern: structured fields rather than free-form JSON.
// Trigger fields (event_type, min_severity) use the identical schema as
// AlertRuleConditions so the backend evaluator can reuse _rule_matches.
export default function PlaybookFormModal({ open, onClose, onSaved, playbook }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    if (playbook) {
      setForm({
        name: playbook.name,
        description: playbook.description || "",
        event_type: playbook.trigger_conditions?.event_type || "",
        min_severity: playbook.trigger_conditions?.min_severity || "",
        block_ip: playbook.actions?.block_ip || false,
        disable_account: playbook.actions?.disable_account || false,
        slack_notify: playbook.actions?.slack_notify || false,
        auto_create_incident: playbook.actions?.auto_create_incident || false,
        enabled: playbook.enabled,
      });
    } else {
      setForm(EMPTY);
    }
    setError("");
  }, [open, playbook]);

  function set(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSave() {
    if (!form.name.trim()) {
      setError("Name is required.");
      return;
    }
    setSaving(true);
    setError("");
    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      trigger: {
        event_type: form.event_type.trim() || null,
        min_severity: form.min_severity || null,
      },
      actions: {
        block_ip: form.block_ip,
        disable_account: form.disable_account,
        slack_notify: form.slack_notify,
        auto_create_incident: form.auto_create_incident,
      },
      enabled: form.enabled,
    };
    try {
      const saved = playbook ? await updatePlaybook(playbook.id, payload) : await createPlaybook(payload);
      onSaved(saved);
      onClose();
    } catch {
      setError("Could not save that playbook.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={playbook ? "Edit playbook" : "New playbook"} width={540}>
      {error && (
        <div role="alert" className="mb-4 text-body-regular text-status-rose-text">
          {error}
        </div>
      )}

      <FieldLabel label="Name">
        <TextInput value={form.name} onChange={(e) => set("name", e.target.value)} maxLength={255} />
      </FieldLabel>
      <FieldLabel label="Description" hint="Optional">
        <TextInput value={form.description} onChange={(e) => set("description", e.target.value)} maxLength={2000} />
      </FieldLabel>

      <fieldset className="m-0 mb-4 border-0 border-t border-border-table p-0 pt-3">
        <legend className="p-0 pr-2 text-body-2-medium text-text-secondary">When a log matches</legend>
        <FieldLabel label="Match event type" hint="Optional — exact match">
          <TextInput value={form.event_type} onChange={(e) => set("event_type", e.target.value)} maxLength={100} />
        </FieldLabel>
        <FieldLabel label="Minimum severity" hint="Optional">
          <Select value={form.min_severity} onChange={(e) => set("min_severity", e.target.value)}>
            <option value="">Any</option>
            <option value="ok">Info</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </Select>
        </FieldLabel>
      </fieldset>

      <fieldset className="m-0 mb-5 border-0 border-t border-border-table p-0 pt-3">
        <legend className="p-0 pr-2 text-body-2-medium text-text-secondary">Then</legend>
        <div className="flex flex-col gap-2">
          <Checkbox
            label="Create an incident"
            checked={form.auto_create_incident}
            onChange={(e) => set("auto_create_incident", e.target.checked)}
          />
          <Checkbox
            label="Block the source IP"
            checked={form.block_ip}
            onChange={(e) => set("block_ip", e.target.checked)}
          />
          <Checkbox
            label="Disable the user account"
            checked={form.disable_account}
            onChange={(e) => set("disable_account", e.target.checked)}
          />
          <Checkbox
            label="Send a Slack notification"
            checked={form.slack_notify}
            onChange={(e) => set("slack_notify", e.target.checked)}
          />
        </div>
        <p className="mt-3 mb-0 text-body-2-regular text-text-tertiary">
          Blocking, disabling and Slack are recorded in the log for now; they are not carried out yet.
        </p>
      </fieldset>

      <div className="mb-5">
        <Checkbox label="Enabled" checked={form.enabled} onChange={(e) => set("enabled", e.target.checked)} />
      </div>

      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={handleSave} disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </Button>
      </div>
    </Modal>
  );
}
