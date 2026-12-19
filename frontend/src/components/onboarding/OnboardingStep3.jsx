import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Field, Select, TextInput } from "../auth/fields";
import { Button } from "@/components/base/buttons/button";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control/segmented-control";
import { createSource } from "../../api/sources";
import { getAgent } from "../../api/agents";
import LocalSourcePicker from "../settings/LocalSourcePicker";

export default function OnboardingStep3({ onBack, agentId, platform = "windows" }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState("local");
  // Real capability status for the "Needs Administrator"/"Requires Sysmon"
  // badges (see LocalSourcePicker) — fetched once here rather than
  // threaded through OnboardingPage's state, since Step 2 already
  // guarantees agentId is a real, at-least-pending agent by the time this
  // step is reachable. Stays null (falls back to static badges) if the
  // agent hasn't heartbeated with a capability value yet.
  const [agentCapabilities, setAgentCapabilities] = useState(null);

  useEffect(() => {
    if (!agentId) return;
    getAgent(agentId)
      .then((agent) =>
        setAgentCapabilities({
          event_log_reader_member: agent.event_log_reader_member,
          sysmon_installed: agent.sysmon_installed,
        }),
      )
      .catch(() => {});
  }, [agentId]);
  const [remote, setRemote] = useState({
    protocol: "ssh",
    host: "",
    port: "22",
    username: "",
    authMethod: "ssh_key",
    credential: "",
  });
  const [localSources, setLocalSources] = useState([]);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);

  const modeHint =
    mode === "local"
      ? "Collects from this host directly. No credentials needed."
      : "Connects to a remote host over the network using the credentials below.";

  async function startCollection() {
    setError("");
    setStarting(true);
    try {
      if (mode === "local") {
        for (const s of localSources) {
          await createSource({ name: s.name, type: "local", agent_id: agentId || null, path: s.path, tags: [] });
        }
      } else {
        await createSource({
          name: `${remote.host} (${remote.protocol})`,
          type: "remote",
          protocol: remote.protocol,
          host: remote.host,
          port: Number(remote.port) || 22,
          username: remote.username,
          credential_type: remote.authMethod,
          credential: remote.credential,
          tags: [],
        });
      }
      navigate("/app");
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(
        Array.isArray(detail)
          ? detail.map((d) => d.msg).join(" ")
          : detail || "Could not save your sources. Try again.",
      );
      setStarting(false);
    }
  }

  return (
    <div>
      <h1 className="m-0 text-title-1-semibold text-text-primary">Choose what to collect</h1>
      <p className="mt-1 mb-6 max-w-2xl text-body-regular text-text-secondary">
        Start narrow. Every source you enable adds noise as well as coverage; you can add more once your rules are
        tuned.
      </p>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-status-rose-text/40 bg-status-rose-background px-3 py-2.5 text-body-regular text-status-rose-text"
        >
          {error}
        </div>
      )}

      <div className="mb-1">
        <SegmentedControl
          aria-label="Where to collect from"
          selectedKeys={[mode]}
          onSelectionChange={(keys) => {
            const next = [...keys][0];
            if (next) setMode(String(next));
          }}
        >
          <SegmentedControlItem id="local">Local: this host</SegmentedControlItem>
          <SegmentedControlItem id="remote">Remote: over network</SegmentedControlItem>
        </SegmentedControl>
      </div>
      <p className="mt-2 mb-5 text-body-2-regular text-text-tertiary">{modeHint}</p>

      {mode === "remote" && (
        <div className="mb-6 rounded-2xl border border-border-table bg-background-secondary-default p-5">
          <div className="tp-grid-2">
            <Field label="Protocol">
              <Select value={remote.protocol} onChange={(e) => setRemote({ ...remote, protocol: e.target.value })}>
                <option value="ssh">SSH</option>
                <option value="winrm" disabled>
                  WinRM (coming soon)
                </option>
                <option value="syslog" disabled>
                  Syslog UDP/TCP (coming soon)
                </option>
              </Select>
            </Field>
            <Field label="Host">
              <TextInput
                value={remote.host}
                onChange={(e) => setRemote({ ...remote, host: e.target.value })}
                placeholder="10.0.4.22"
              />
            </Field>
            <Field label="Port">
              <TextInput
                value={remote.port}
                onChange={(e) => setRemote({ ...remote, port: e.target.value })}
                placeholder="22"
              />
            </Field>
            <Field label="Username">
              <TextInput
                value={remote.username}
                onChange={(e) => setRemote({ ...remote, username: e.target.value })}
                placeholder="svc_truepositive"
              />
            </Field>
            <Field label="Authentication">
              <Select value={remote.authMethod} onChange={(e) => setRemote({ ...remote, authMethod: e.target.value })}>
                <option value="ssh_key">SSH private key</option>
                <option value="password">Password</option>
                <option value="kerberos" disabled>
                  Kerberos (coming soon)
                </option>
              </Select>
            </Field>
            <Field label="Credential">
              <TextInput
                type="password"
                value={remote.credential}
                onChange={(e) => setRemote({ ...remote, credential: e.target.value })}
                placeholder="id_ed25519"
              />
            </Field>
          </div>
          <p className="mt-2 mb-0 text-body-2-regular text-text-tertiary">
            Credentials are encrypted at rest and never leave your workspace. Connection testing isn&rsquo;t available
            yet.
          </p>
        </div>
      )}

      {mode === "local" && (
        <div className="mb-6 rounded-2xl border border-border-table bg-background-secondary-default p-5">
          <LocalSourcePicker
            key={platform}
            platform={platform}
            agentCapabilities={agentCapabilities}
            onChange={setLocalSources}
          />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="secondary" onClick={onBack}>
          Back
        </Button>
        <Button
          disabled={starting || (mode === "local" ? localSources.length === 0 : !remote.host || !remote.credential)}
          onClick={startCollection}
        >
          {starting ? "Starting…" : "Start collection"}
        </Button>
      </div>
    </div>
  );
}
