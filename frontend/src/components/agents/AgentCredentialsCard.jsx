import { useState } from "react";
import { Button } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import { CopyButton } from "../common/CopyButton";
import { cx } from "@/utils/cx";
import { externalApiUrl } from "../../utils/api";
import { downloadWindowsAgent, downloadWindowsInstaller } from "../../utils/agentDownload";

function formatExpiryBadge(expiresAt) {
  if (!expiresAt) return "Expires in 24h";
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return "Expired";
  const hours = Math.floor(ms / 3_600_000);
  if (hours >= 1) return `Expires in ${hours}h`;
  return `Expires in ${Math.max(1, Math.floor(ms / 60_000))}m`;
}

export default function AgentCredentialsCard({ agent, enrollmentKey, platform, embedded = false }) {
  const [revealKey, setRevealKey] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  // A real absolute URL, not the SPA's own relative "/api" baseURL -- the
  // standalone agent process has no page to resolve a relative path against
  // (confirmed this session: copy-pasting the raw relative baseURL here
  // produced a Server URL the agent couldn't connect with at all).
  const serverUrl = externalApiUrl();
  const installCmd = `python tp_agent.py --url ${serverUrl} --id ${agent.id} --key ${enrollmentKey}`;

  async function handleDownloadWindowsAgent() {
    setDownloading(true);
    setError("");
    try {
      await downloadWindowsAgent({ id: agent.id, key: enrollmentKey });
    } catch {
      setError("Could not download the agent. Try again.");
    } finally {
      setDownloading(false);
    }
  }

  const mask = "•".repeat(20);

  const rows = [
    { label: "Server URL", value: serverUrl, copy: serverUrl },
    { label: "Agent ID", value: agent.id, copy: agent.id },
    {
      label: "Enrollment key",
      value: revealKey ? enrollmentKey : mask,
      copy: enrollmentKey,
      toggle: true,
    },
  ];

  return (
    <div
      className={cx(
        "bui-scope flex flex-col gap-4",
        !embedded && "rounded-2xl border border-border-table bg-background-secondary-default p-5",
      )}
    >
      {error && (
        <div role="alert" className="text-body-regular text-status-rose-text">
          {error}
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <h3 className="m-0 text-headline-medium text-text-primary">Enrollment credentials</h3>
        <Chip variant="bold" color="orange">
          {formatExpiryBadge(agent.enrollment_expires_at)}
        </Chip>
      </div>

      <dl className="m-0 flex flex-col gap-2">
        {rows.map((r) => (
          <div
            key={r.label}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-border-table bg-background-primary-default px-3 py-2"
          >
            <dt className="w-28 shrink-0 text-body-2-regular text-text-tertiary">{r.label}</dt>
            <dd className="m-0 min-w-0 flex-1 basis-40 truncate font-mono text-body-regular text-text-primary">
              {r.value}
            </dd>
            <span className="flex items-center gap-1">
              {/* Copy works while hidden: selecting the masked text would copy the dots. */}
              <CopyButton value={r.copy} label={`Copy ${r.label.toLowerCase()}`} />
              {r.toggle && (
                <Button variant="secondary" size="small" onClick={() => setRevealKey((v) => !v)}>
                  {revealKey ? "Hide" : "Reveal"}
                </Button>
              )}
            </span>
          </div>
        ))}
      </dl>

      {platform === "windows" ? (
        <>
          <Button className="self-start" onClick={downloadWindowsInstaller}>
            Download agent installer for Windows
          </Button>
          <p className="m-0 text-body-2-regular text-text-secondary">
            A normal Windows installer: license terms, install location, a Start Menu shortcut and an uninstaller under
            Settings → Apps. After installing, open the app and paste in the Server URL, Agent ID and Enrollment key
            above.
          </p>
          <p className="m-0 rounded-xl border border-border-table bg-background-primary-default p-3 text-body-2-regular text-text-secondary">
            Windows may show a &quot;Windows protected your PC&quot; warning before the installer runs. That&apos;s
            because the installer isn&apos;t code-signed yet, not a sign anything is wrong. Choose{" "}
            <strong>More info</strong>, then <strong>Run anyway</strong>.
          </p>
          <details className="group">
            <summary className="cursor-pointer text-body-medium text-text-secondary outline-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring">
              Advanced: portable .exe or run manually via Python
            </summary>
            <div className="mt-3 flex flex-col gap-3">
              <Button
                variant="secondary"
                className="self-start"
                disabled={downloading}
                onClick={handleDownloadWindowsAgent}
              >
                {downloading ? "Preparing download…" : "Download pre-configured .exe (no installer)"}
              </Button>
              <p className="m-0 text-body-2-regular text-text-secondary">
                Downloads <code>truepositive-agent.exe</code>, already configured for this agent: nothing to paste, but
                no Start Menu entry or uninstaller. The same SmartScreen warning applies.
              </p>
              <div className="overflow-x-auto rounded-xl border border-border-table bg-background-primary-default p-3 font-mono text-body-2-regular whitespace-nowrap text-text-primary">
                $ {installCmd}
              </div>
            </div>
          </details>
        </>
      ) : (
        <>
          <p className="m-0 text-body-2-regular text-text-secondary">
            A packaged installer for {platform} is a future release. Run this manually for now:
          </p>
          <div className="overflow-x-auto rounded-xl border border-border-table bg-background-primary-default p-3 font-mono text-body-2-regular whitespace-nowrap text-text-primary">
            $ {installCmd}
          </div>
        </>
      )}
    </div>
  );
}
