import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/base/buttons/button";
import { cx } from "@/utils/cx";
import { createAgent, getAgent } from "../../api/agents";
import { formatFullTimestamp } from "../../utils/format";
import { apiErrorMessage } from "../../utils/api";
import AgentCredentialsCard from "./AgentCredentialsCard";

const PLATFORMS = [
  { id: "windows", label: "Windows", detail: "Installer · 2016+" },
  { id: "linux", label: "Linux", detail: "deb · rpm" },
  { id: "docker", label: "Docker", detail: "compose" },
  { id: "kubernetes", label: "Kubernetes", detail: "DaemonSet" },
];

const POLL_INTERVAL_MS = 3000;
const POLL_MAX_ATTEMPTS = 100; // ~5 minutes

// Platform picker + "generate credentials" + live connection status, shared
// by onboarding step 2 and the Settings -> Sources "Deploy agent" modal, so
// people who skip agent setup during onboarding aren't stuck without a way
// back in.
// `allowReset` shows a "Deploy another agent" action once credentials exist,
// so a persistently-embedded panel (Settings -> Sources) can be reused for a
// second/third agent without navigating away and back to remount it. Off by
// default — onboarding only ever deploys one agent per visit.
export default function AgentEnrollmentPanel({ onAgentCreated, onConnected, allowReset = false }) {
  const [platform, setPlatform] = useState("windows");
  const [agent, setAgent] = useState(null);
  const [enrollmentKey, setEnrollmentKey] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const pollAttempts = useRef(0);

  const connected = agent?.status === "connected";

  function handleReset() {
    pollAttempts.current = 0;
    setAgent(null);
    setEnrollmentKey("");
    setError("");
  }

  async function handleGenerate() {
    setError("");
    setCreating(true);
    try {
      const created = await createAgent({ name: `${platform}-agent`, platform });
      setAgent(created.agent);
      setEnrollmentKey(created.enrollment_key);
      onAgentCreated?.(created.agent);
    } catch (err) {
      setError(apiErrorMessage(err, "Could not generate credentials. Try again."));
    } finally {
      setCreating(false);
    }
  }

  async function refetchAgent() {
    if (!agent) return;
    try {
      setAgent(await getAgent(agent.id));
    } catch {
      // transient — the next poll tick (or manual click) will retry
    }
  }

  useEffect(() => {
    if (!agent || connected) return undefined;
    pollAttempts.current = 0;
    const interval = window.setInterval(() => {
      pollAttempts.current += 1;
      if (pollAttempts.current > POLL_MAX_ATTEMPTS) {
        window.clearInterval(interval);
        return;
      }
      refetchAgent();
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agent?.id, connected]);

  useEffect(() => {
    if (connected) onConnected?.(agent);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connected]);

  return (
    <div className="bui-scope flex flex-col gap-5">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-status-rose-text/40 bg-status-rose-background px-3 py-2.5 text-body-regular text-status-rose-text"
        >
          {error}
        </div>
      )}

      <div role="radiogroup" aria-label="Platform" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {PLATFORMS.map((p) => {
          const selected = platform === p.id;
          return (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={!!agent}
              onClick={() => setPlatform(p.id)}
              className={cx(
                "min-h-14 rounded-xl border p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                selected
                  ? "border-border-focus-ring bg-background-secondary-hover"
                  : "border-border-table bg-background-secondary-default hover:bg-background-secondary-hover",
                agent ? "cursor-default" : "cursor-pointer",
                agent && !selected && "opacity-50",
              )}
            >
              <div className="text-body-medium text-text-primary">{p.label}</div>
              <div className="text-body-2-regular text-text-tertiary">{p.detail}</div>
            </button>
          );
        })}
      </div>

      {!agent ? (
        <section className="rounded-2xl border border-border-table bg-background-secondary-default p-5">
          <h3 className="m-0 mb-3 text-headline-medium text-text-primary">Enrollment credentials</h3>
          <Button disabled={creating} onClick={handleGenerate}>
            {creating ? "Generating…" : "Generate enrollment credentials"}
          </Button>
        </section>
      ) : (
        <AgentCredentialsCard agent={agent} enrollmentKey={enrollmentKey} platform={platform} />
      )}

      {agent && (
        <div
          className={cx(
            "flex flex-wrap items-center gap-3 rounded-xl border p-4",
            connected ? "border-status-lime-text/50" : "border-border-table",
          )}
        >
          <span
            aria-hidden="true"
            className={cx(
              "size-2.5 shrink-0 rounded-full",
              connected ? "bg-status-lime-text" : "bg-status-orange-text",
            )}
          />
          <div className="min-w-0 flex-1 basis-60">
            <div className="text-body-medium text-text-primary">
              {connected ? "Agent connected" : "Waiting for first heartbeat"}
            </div>
            <div className={cx("text-body-2-regular text-text-secondary", connected && "font-mono")}>
              {connected
                ? `${agent.hostname} · last heartbeat ${agent.last_seen_at ? formatFullTimestamp(agent.last_seen_at) : "just now"}`
                : "Run the command above. The agent checks in within about 30 seconds."}
            </div>
          </div>
          {!connected && (
            <Button variant="secondary" onClick={refetchAgent}>
              Verify connection
            </Button>
          )}
          {allowReset && (
            <Button variant="secondary" onClick={handleReset}>
              Deploy another agent
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
