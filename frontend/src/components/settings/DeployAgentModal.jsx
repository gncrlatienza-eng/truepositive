import AgentEnrollmentPanel from "../agents/AgentEnrollmentPanel";
import Modal from "../common/Modal";

// The credential-generation workflow (platform picker, generate, credentials,
// download) lives in a modal rather than inline in Settings: it is tall and
// multi-step enough that a narrow column made it look stretched.
export default function DeployAgentModal({ open, onClose, onAgentCreated }) {
  return (
    <Modal open={open} onClose={onClose} title="Install an agent" width={720}>
      <p className="m-0 mb-4 text-body-regular text-text-secondary">
        Generate credentials and install the agent on the host you want to monitor. If a previous agent went offline for
        good (uninstalled, decommissioned), deploy a new one here instead of reviving the old one, and delete the stale
        row once its replacement is connected.
      </p>
      <AgentEnrollmentPanel allowReset onAgentCreated={onAgentCreated} />
    </Modal>
  );
}
