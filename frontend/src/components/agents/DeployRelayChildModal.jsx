import { useState } from "react";
import { createRelayChild } from "../../api/agents";
import { downloadWindowsInstaller } from "../../utils/agentDownload";
import { apiErrorMessage } from "../../utils/api";
import Modal from "../common/Modal";
import { CopyButton } from "../common/CopyButton";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control/segmented-control";

const PLATFORMS = [
  { id: "windows", label: "Windows" },
  { id: "linux", label: "Linux" },
];

function CredentialRow({ label, value, children }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-border-table bg-background-primary-default px-3 py-2">
      <dt className="w-28 shrink-0 text-body-2-regular text-text-tertiary">{label}</dt>
      <dd className="m-0 min-w-0 flex-1 basis-40 truncate font-mono text-body-regular text-text-primary">{value}</dd>
      <span className="flex items-center gap-1">{children}</span>
    </div>
  );
}

// Phase 1 manual pairing: generates a relay child's credentials directly from
// the dashboard. Creating them here *is* the authorization, same trust model
// as the normal "Deploy an agent" flow (see relay_service.create_relay_child).
// What differs from a normal agent: this device connects to the *hub's* local
// network address, not the public Server URL, so the installer's connect
// screen needs "Connect through a hub on this network" picked explicitly.
export default function DeployRelayChildModal({ open, onClose, hub, onChildCreated }) {
  const [name, setName] = useState("");
  const [platform, setPlatform] = useState("windows");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null); // { agent, enrollment_key, hub_relay_addr }
  const [revealKey, setRevealKey] = useState(false);

  function handleClose() {
    setName("");
    setPlatform("windows");
    setError("");
    setResult(null);
    setRevealKey(false);
    onClose();
  }

  async function handleGenerate() {
    setError("");
    setCreating(true);
    try {
      const created = await createRelayChild({
        hub_agent_id: hub.id,
        name: name.trim() || `${platform}-device`,
        platform,
      });
      setResult(created);
      onChildCreated?.(created.agent);
    } catch (err) {
      setError(apiErrorMessage(err, "Could not generate credentials. Try again."));
    } finally {
      setCreating(false);
    }
  }

  return (
    <Modal open={open} onClose={handleClose} title={`Deploy a device under ${hub?.name || "the hub"}`} width={640}>
      <div className="flex flex-col gap-4">
        <p className="m-0 text-body-regular text-text-secondary">
          This device&apos;s logs will route through <strong>{hub?.name}</strong> instead of connecting to the server
          directly. {hub?.name} needs to stay running and connected for this device&apos;s data to reach the dashboard.
        </p>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-status-rose-text/40 bg-status-rose-background px-3 py-2.5 text-body-regular text-status-rose-text"
          >
            {error}
          </div>
        )}

        {!result ? (
          <>
            <Input label="Device name" value={name} onChange={setName} placeholder="e.g. Kid's laptop" />
            <SegmentedControl
              aria-label="Platform"
              selectedKeys={[platform]}
              onSelectionChange={(keys) => {
                const next = [...keys][0];
                if (next) setPlatform(String(next));
              }}
            >
              {PLATFORMS.map((p) => (
                <SegmentedControlItem key={p.id} id={p.id}>
                  {p.label}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
            <Button className="self-start" disabled={creating} onClick={handleGenerate}>
              {creating ? "Generating…" : "Generate credentials"}
            </Button>
          </>
        ) : (
          <>
            <dl className="m-0 flex flex-col gap-2">
              {result.hub_relay_addr ? (
                <CredentialRow label="Hub address" value={result.hub_relay_addr}>
                  <CopyButton value={result.hub_relay_addr} label="Copy hub address" />
                </CredentialRow>
              ) : (
                <p className="m-0 rounded-xl border border-border-table bg-background-primary-default p-3 text-body-regular text-status-yellow-text">
                  Hub address not known yet. Make sure {hub?.name}&apos;s agent is running and connected, then close and
                  reopen this dialog.
                </p>
              )}
              <CredentialRow label="Agent ID" value={result.agent.id}>
                <CopyButton value={result.agent.id} label="Copy agent ID" />
              </CredentialRow>
              <CredentialRow label="Enrollment key" value={revealKey ? result.enrollment_key : "•".repeat(20)}>
                <CopyButton value={result.enrollment_key} label="Copy enrollment key" />
                <Button variant="secondary" size="small" onClick={() => setRevealKey((v) => !v)}>
                  {revealKey ? "Hide" : "Reveal"}
                </Button>
              </CredentialRow>
            </dl>

            {platform === "windows" && (
              <Button className="self-start" onClick={downloadWindowsInstaller}>
                Download agent installer for Windows
              </Button>
            )}
            <p className="m-0 text-body-2-regular text-text-secondary">
              Install this on the other device the normal way. When it asks how to connect, choose{" "}
              <strong>&quot;Connect through a hub on this network&quot;</strong> (not the default &quot;Connect directly
              to server&quot;) and paste in the three values above instead of a Server URL.
            </p>
            <Button variant="secondary" className="self-start" onClick={handleClose}>
              Done
            </Button>
          </>
        )}
      </div>
    </Modal>
  );
}
