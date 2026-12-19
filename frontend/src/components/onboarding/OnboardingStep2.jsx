import { useState } from "react";
import { Button } from "@/components/base/buttons/button";
import AgentEnrollmentPanel from "../agents/AgentEnrollmentPanel";

export default function OnboardingStep2({ onBack, onNext, onAgentCreated }) {
  // Continue only proceeds once the agent has actually sent a real heartbeat
  // (AgentEnrollmentPanel's onConnected fires from its own live poll of
  // GET /agents/{id}), so someone who deployed a real agent can be told apart
  // from someone who hasn't. "Skip" stays as the explicit bypass for people
  // not deploying right now.
  const [agentConnected, setAgentConnected] = useState(false);
  return (
    <div>
      <h1 className="m-0 text-title-1-semibold text-text-primary">Deploy your first agent</h1>
      <p className="mt-1 mb-6 max-w-2xl text-body-regular text-text-secondary">
        The agent reads logs locally and ships them over TLS. Install it on the host you want to monitor first, usually
        a domain controller or jump box.
      </p>

      <div className="mb-6">
        <AgentEnrollmentPanel onAgentCreated={onAgentCreated} onConnected={() => setAgentConnected(true)} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="secondary" onClick={onBack}>
          Back
        </Button>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" onClick={onNext}>
            Skip, I&rsquo;ll deploy later
          </Button>
          <Button
            onClick={onNext}
            disabled={!agentConnected}
            title={agentConnected ? undefined : "Waiting for the agent's first heartbeat, or use Skip"}
          >
            Continue
          </Button>
        </div>
      </div>
    </div>
  );
}
