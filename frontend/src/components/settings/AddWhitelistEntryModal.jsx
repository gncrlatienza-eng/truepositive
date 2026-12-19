import { useState } from "react";
import { Field, TextInput, ErrorBanner } from "../auth/fields";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control/segmented-control";
import Modal from "../common/Modal";
import { createWhitelistEntry } from "../../api/whitelist";

const TYPES = [
  { id: "ip", label: "IP address" },
  { id: "domain", label: "Domain" },
  { id: "hash", label: "Hash" },
  { id: "user", label: "User" },
];

export default function AddWhitelistEntryModal({ open, onClose, onSaved }) {
  const [type, setType] = useState("ip");
  const [value, setValue] = useState("");
  const [reason, setReason] = useState("");
  const [hasExpiry, setHasExpiry] = useState(false);
  const [expiresAt, setExpiresAt] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function reset() {
    setType("ip");
    setValue("");
    setReason("");
    setHasExpiry(false);
    setExpiresAt("");
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const entry = await createWhitelistEntry({
        type,
        value,
        reason: reason || null,
        expires_at: hasExpiry && expiresAt ? new Date(expiresAt).toISOString() : null,
      });
      onSaved(entry);
      reset();
      onClose();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(Array.isArray(detail) ? detail.map((d) => d.msg).join(" ") : detail || "Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add allowlist entry">
      <form onSubmit={handleSubmit}>
        <ErrorBanner>{error}</ErrorBanner>

        <div className="mb-4 overflow-x-auto">
          <SegmentedControl
            aria-label="Entry type"
            selectedKeys={[type]}
            onSelectionChange={(keys) => {
              const next = [...keys][0];
              if (next) setType(String(next));
            }}
          >
            {TYPES.map((t) => (
              <SegmentedControlItem key={t.id} id={t.id}>
                {t.label}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </div>

        <Field label="Value" hint={type === "ip" ? "Single IP or CIDR range, e.g. 10.0.0.5 or 10.0.0.0/24" : undefined}>
          <TextInput value={value} onChange={(e) => setValue(e.target.value)} required />
        </Field>

        <Field label="Reason" hint="Optional. Shown to teammates reviewing this entry.">
          <TextInput value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>

        <div className="mb-3">
          <Checkbox isSelected={hasExpiry} onChange={setHasExpiry}>
            Set expiry date
          </Checkbox>
        </div>
        {hasExpiry && (
          <Field label="Expires on">
            <TextInput type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} required />
          </Field>
        )}

        <div className="mt-5 flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Adding…" : "Add entry"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
