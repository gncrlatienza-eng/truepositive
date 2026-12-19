import { useEffect, useRef, useState } from "react";
import { createSchedule, deleteSchedule, listSchedules } from "../../api/reports";
import { useToast } from "../common/Toast";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { AlertDialog, Modal, ModalBody, ModalHeader } from "@/components/base/modal/modal";
import { Select, SelectItem } from "@/components/base/select/select";
import { REPORT_TYPE_OPTIONS } from "./reportUtils";

function PeriodSelect({ label, value, onChange }) {
  return (
    <Select
      label={label}
      popoverClassName="bui-scope"
      selectedKey={value}
      onSelectionChange={(key) => key && onChange(String(key))}
    >
      {REPORT_TYPE_OPTIONS.map((o) => (
        <SelectItem key={o.key} id={o.key}>
          {o.label}
        </SelectItem>
      ))}
    </Select>
  );
}

export default function ScheduleModal({ open, onClose }) {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState("daily");
  const [frequency, setFrequency] = useState("daily");
  const [email, setEmail] = useState("");
  const [creating, setCreating] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const emailRef = useRef(null);
  const showToast = useToast();

  function refresh() {
    listSchedules()
      .then(setSchedules)
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    if (open) refresh();
  }, [open]);

  async function handleCreate(e) {
    e.preventDefault();
    if (!email.trim()) return;
    setCreating(true);
    try {
      const created = await createSchedule({ report_type: type, frequency, email: email.trim() });
      setSchedules((prev) => [created, ...prev]);
      setEmail("");
    } catch {
      showToast("Could not create that schedule.", "error");
    } finally {
      setCreating(false);
    }
  }

  async function confirmDelete() {
    if (!confirmTarget) return;
    try {
      await deleteSchedule(confirmTarget.id);
      setSchedules((prev) => prev.filter((s) => s.id !== confirmTarget.id));
      // The deleted row's button held focus; without a new target the modal
      // loses keyboard focus (and Escape stops closing it).
      setTimeout(() => emailRef.current?.focus(), 50);
    } catch {
      showToast("Could not delete that schedule.", "error");
    }
  }

  return (
    <>
      <Modal isOpen={open} onOpenChange={(o) => !o && onClose()} size="md" className="bui-scope">
        <ModalHeader
          title="Schedule delivery"
          description="Reports matching an active schedule are emailed when generated. If SMTP isn't configured on this server, delivery is only logged."
          closeLabel="Close"
        />
        <ModalBody>
          <form onSubmit={handleCreate} className="mb-4 flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <PeriodSelect label="Report" value={type} onChange={setType} />
              <PeriodSelect label="Every" value={frequency} onChange={setFrequency} />
            </div>
            <Input
              ref={emailRef}
              label="Email"
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="soc@example.com"
            />
            <Button type="submit" className="self-start" disabled={creating}>
              {creating ? "Adding…" : "Add schedule"}
            </Button>
          </form>

          {!loading &&
            (schedules.length === 0 ? (
              <p className="m-0 text-body-regular text-text-tertiary">No schedules yet.</p>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {schedules.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center gap-3 rounded-xl border border-border-table bg-background-primary-default px-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-body-medium text-text-primary">{s.email}</div>
                      <div className="text-body-2-regular text-text-tertiary">
                        {s.report_type} report, every {s.frequency}
                      </div>
                    </div>
                    <Button variant="secondary" size="small" onClick={() => setConfirmTarget(s)}>
                      Delete
                    </Button>
                  </li>
                ))}
              </ul>
            ))}
        </ModalBody>
      </Modal>

      <AlertDialog
        isOpen={!!confirmTarget}
        onOpenChange={(o) => !o && setConfirmTarget(null)}
        title="Delete schedule?"
        description={`Stop sending the ${confirmTarget?.report_type} report to ${confirmTarget?.email}?`}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        className="bui-scope"
      />
    </>
  );
}
