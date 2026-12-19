import { useState } from "react";
import { Button } from "@/components/base/buttons/button";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/base/modal/modal";
import { Textarea } from "@/components/base/textarea/textarea";

// One dialog for the three status changes that take an optional note. They
// were three near-identical modals (Resolve, Escalate, False positive).
export const ACTIONS = {
  resolved: {
    title: "Resolve incident",
    description: "Mark this incident as resolved. You can add a resolution note.",
    placeholder: "Resolution note (optional)",
    confirm: "Resolve",
  },
  investigating: {
    title: "Escalate incident",
    description: "Move this incident to Investigating, meaning active triage has started.",
    placeholder: "Escalation note (optional)",
    confirm: "Escalate",
  },
  false_positive: {
    title: "Mark as false positive",
    description:
      "It wasn't a real threat. Kept separate from Resolve so the false-positive rate stays visible for tuning detection rules.",
    placeholder: "Why was this a false positive? (optional)",
    confirm: "Mark false positive",
  },
};

// `action` is a status key from ACTIONS, or null while closed.
export default function IncidentActionDialog({ action, onClose, onConfirm }) {
  const [note, setNote] = useState("");
  const config = ACTIONS[action];

  function close() {
    setNote("");
    onClose();
  }

  return (
    <Modal isOpen={!!action} onOpenChange={(o) => !o && close()} size="md" className="bui-scope">
      {config && (
        <>
          <ModalHeader title={config.title} description={config.description} closeLabel="Close" />
          <ModalBody>
            <Textarea aria-label="Note" placeholder={config.placeholder} rows={4} value={note} onChange={setNote} />
          </ModalBody>
          <ModalFooter>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                onConfirm(action, note);
                setNote("");
              }}
            >
              {config.confirm}
            </Button>
          </ModalFooter>
        </>
      )}
    </Modal>
  );
}
