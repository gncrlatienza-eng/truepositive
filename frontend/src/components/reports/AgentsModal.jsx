import { formatTimestamp } from "../../utils/format";
import { Chip } from "@/components/base/badges/chip";
import { Modal, ModalBody, ModalHeader } from "@/components/base/modal/modal";
import { AGENT_CHIP } from "./reportUtils";

// Coverage drill-down: real per-agent rows from the same `agents` array
// report_service already computed (name/hostname/platform/status/last_seen_at),
// so no separate fetch is needed.
export default function AgentsModal({ open, onClose, agents }) {
  return (
    <Modal isOpen={open} onOpenChange={(o) => !o && onClose()} size="md" className="bui-scope">
      <ModalHeader title="Agents in this report" closeLabel="Close" />
      <ModalBody>
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {agents.map((a) => (
            <li
              key={a.name}
              className="flex items-center justify-between gap-3 rounded-xl border border-border-table bg-background-primary-default px-3 py-2.5"
            >
              <div className="min-w-0">
                <div className="truncate text-body-medium text-text-primary">{a.name}</div>
                <div className="truncate text-body-2-regular text-text-tertiary">
                  {a.hostname || "not registered yet"} · {a.platform}
                  {a.last_seen_at ? ` · last seen ${formatTimestamp(a.last_seen_at)}` : ""}
                </div>
              </div>
              <Chip variant="bold" color={AGENT_CHIP[a.status] ?? "neutral"}>
                {a.status}
              </Chip>
            </li>
          ))}
        </ul>
      </ModalBody>
    </Modal>
  );
}
