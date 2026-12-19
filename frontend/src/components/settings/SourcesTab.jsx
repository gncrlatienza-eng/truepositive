import { useEffect, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { theme } from "../../styles/theme";
import { deleteAgent, listAgents, setPrimaryAgent } from "../../api/agents";
import { useScope } from "../../context/ScopeContext";
import { deleteSource, listSources, updateSource } from "../../api/sources";
import AgentCredentialsCard from "../agents/AgentCredentialsCard";
import DeployRelayChildModal from "../agents/DeployRelayChildModal";
import ConfirmModal from "../common/ConfirmModal";
import ConnectSourceModal from "./ConnectSourceModal";
import DeployAgentModal from "./DeployAgentModal";
import SourceDetailModal from "./SourceDetailModal";
import { computeSourceHealth, HEALTH_COLOR_HEX } from "../../utils/sourceHealth";
import { Button } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import {
  Dropdown,
  DropdownGroup,
  DropdownItem,
  DropdownPopover,
  DropdownTrigger,
} from "@/components/base/dropdown/dropdown";
import { Skeleton } from "@/components/base/skeleton/skeleton";

const AGENT_DOT = {
  connected: "bg-status-lime-text",
  pending: "bg-status-yellow-text",
  disconnected: "bg-status-orange-text",
};

function relativeTime(iso) {
  if (!iso) return "never";
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  return `${Math.floor(seconds / 3600)}h ago`;
}

// A pending agent's enrollment_key stays visible (backend-decrypted) for the
// same 24h window enrollment_expires_at tracks. It is computed from the
// timestamp, not from the key's presence, so a tab left open flips to
// "expired" without a refetch.
function isEnrollmentExpired(agent) {
  return (
    agent.status === "pending" &&
    !!agent.enrollment_expires_at &&
    new Date(agent.enrollment_expires_at).getTime() <= Date.now()
  );
}

const MENU_TRIGGER =
  "inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-border-button-default bg-transparent text-text-primary hover:bg-background-secondary-hover";

function RowMenu({ label, children }) {
  return (
    <Dropdown>
      <DropdownTrigger aria-label={label} className={MENU_TRIGGER}>
        <MoreHorizontal size={16} strokeWidth={1.6} aria-hidden="true" />
      </DropdownTrigger>
      <DropdownPopover aria-label={label} placement="bottom end" variant="compact" className="bui-scope w-[190px]">
        <DropdownGroup>{children}</DropdownGroup>
      </DropdownPopover>
    </Dropdown>
  );
}

// Presses on controls inside a clickable row must not open the row.
const stopRowPress = {
  onClick: (e) => e.stopPropagation(),
  onKeyDown: (e) => e.stopPropagation(),
};

function AgentRow({ agent: a, onSetPrimary, onDelete }) {
  const expired = isEnrollmentExpired(a);
  const showCredentials = a.status === "pending" && !expired && !!a.enrollment_key;
  return (
    <li className="rounded-xl border border-border-table bg-background-secondary-default">
      <div className="flex flex-wrap items-center gap-3 p-3">
        <span
          aria-hidden="true"
          className={`size-2 shrink-0 rounded-full ${AGENT_DOT[a.status] ?? "bg-text-tertiary"}`}
        />
        <div className="min-w-0 flex-1 basis-48">
          <div className="flex flex-wrap items-center gap-2 text-body-medium text-text-primary">
            <span className="truncate">{a.name}</span>
            {a.hostname && <span className="truncate text-text-secondary">{a.hostname}</span>}
            {a.is_primary && (
              <Chip variant="bold" color="cyan">
                Primary
              </Chip>
            )}
            {a.is_relay_child && (
              <Chip variant="bold" color="neutral">
                Relay child
              </Chip>
            )}
          </div>
          <div className={`text-body-2-regular ${expired ? "text-status-rose-text" : "text-text-tertiary"}`}>
            {expired
              ? "Enrollment expired. Deploy a new agent."
              : `${a.status} · last seen ${relativeTime(a.last_seen_at)}`}
          </div>
        </div>
        <RowMenu label={`Actions for ${a.name}`}>
          {!a.is_primary && !a.is_relay_child && (
            <DropdownItem onSelect={() => onSetPrimary(a)} className="text-text-primary">
              Mark as primary
            </DropdownItem>
          )}
          <DropdownItem onSelect={() => onDelete(a)} className="text-status-rose-text">
            Delete
          </DropdownItem>
        </RowMenu>
      </div>
      {showCredentials && (
        <div className="border-t border-border-table p-4">
          <AgentCredentialsCard agent={a} enrollmentKey={a.enrollment_key} platform={a.platform} embedded />
        </div>
      )}
    </li>
  );
}

function SourceRow({ source: s, agents, onOpenDetail, onTogglePause, onEdit, onDelete }) {
  const health = computeSourceHealth(s, agents);
  const colorKey = HEALTH_COLOR_HEX[health.color];
  const dotColor = colorKey ? theme.color.severity[colorKey] : theme.color.textFaint;
  return (
    <li
      role="button"
      tabIndex={0}
      onClick={() => onOpenDetail(s)}
      onKeyDown={(e) => e.key === "Enter" && onOpenDetail(s)}
      title={`${health.label}. Click for details.`}
      className="flex cursor-pointer flex-wrap items-center gap-3 rounded-xl border border-border-table bg-background-secondary-default p-3 outline-none hover:bg-background-secondary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
    >
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: dotColor }} />
      <div className="min-w-0 flex-1 basis-48">
        <div className="truncate text-body-medium text-text-primary">{s.name}</div>
        <div className="truncate font-mono text-body-2-regular text-text-tertiary">
          {s.type === "local" ? s.path || "local" : `${s.protocol}://${s.host}:${s.port}`}
        </div>
      </div>
      <span className="flex items-center gap-2" {...stopRowPress}>
        <Button variant="secondary" size="small" onClick={() => onTogglePause(s)}>
          {s.status === "active" ? "Pause" : "Resume"}
        </Button>
        <RowMenu label={`Actions for ${s.name}`}>
          <DropdownItem onSelect={() => onEdit(s)} className="text-text-primary">
            Edit
          </DropdownItem>
          <DropdownItem onSelect={() => onDelete(s)} className="text-status-rose-text">
            Delete
          </DropdownItem>
        </RowMenu>
      </span>
    </li>
  );
}

function SectionHeader({ title, children }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
      <h2 className="m-0 text-headline-medium text-text-primary">{title}</h2>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export default function SourcesTab() {
  // This tab keeps its own `agents`/`sources` state rather than reading agents
  // off ScopeContext, since it needs richer per-agent fields (enrollment_key,
  // enrollment_expires_at). But is_primary/deleted/created all affect the
  // top-bar machine picker (it gates on "does a hub exist"), so every
  // mutation below also calls the shared refreshAgents.
  const { refreshAgents: refreshScopeAgents } = useScope();
  const [agents, setAgents] = useState([]);
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalSource, setModalSource] = useState(undefined); // undefined = closed, null = create, object = edit
  const [confirmTarget, setConfirmTarget] = useState(null); // { type: "agent" | "source", item }
  const [detailSource, setDetailSource] = useState(null);
  const [deployOpen, setDeployOpen] = useState(false);
  const [deployRelayOpen, setDeployRelayOpen] = useState(false);

  const hub = agents.find((a) => a.is_primary) || null;

  async function refresh() {
    const [agentList, sourceList] = await Promise.all([listAgents(), listSources()]);
    setAgents(agentList);
    setSources(sourceList);
  }

  useEffect(() => {
    refresh()
      .catch(() => setError("Could not load sources. Try refreshing."))
      .finally(() => setLoading(false));
  }, []);

  async function togglePause(source) {
    setError("");
    try {
      const updated = await updateSource(source.id, { status: source.status === "active" ? "paused" : "active" });
      setSources((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    } catch {
      setError("Could not update that source.");
    }
  }

  async function performDeleteSource(source) {
    setError("");
    try {
      await deleteSource(source.id);
      setSources((prev) => prev.filter((s) => s.id !== source.id));
    } catch {
      setError("Could not delete that source.");
    }
  }

  async function performDeleteAgent(agent) {
    setError("");
    try {
      await deleteAgent(agent.id);
      setAgents((prev) => prev.filter((a) => a.id !== agent.id));
      refreshScopeAgents();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(Array.isArray(detail) ? detail.map((d) => d.msg).join(" ") : detail || "Could not delete that agent.");
    }
  }

  async function performSetPrimary(agent) {
    setError("");
    try {
      const updated = await setPrimaryAgent(agent.id);
      // Only one agent is primary at a time: reflect that locally rather than
      // waiting on a refetch.
      setAgents((prev) => prev.map((a) => ({ ...a, is_primary: a.id === updated.id })));
      refreshScopeAgents();
    } catch {
      setError("Could not set that agent as primary.");
    }
  }

  function confirmDelete() {
    if (!confirmTarget) return;
    if (confirmTarget.type === "agent") performDeleteAgent(confirmTarget.item);
    else performDeleteSource(confirmTarget.item);
  }

  function handleSaved(saved) {
    setSources((prev) => {
      const exists = prev.some((s) => s.id === saved.id);
      return exists ? prev.map((s) => (s.id === saved.id ? saved : s)) : [saved, ...prev];
    });
  }

  if (loading) {
    return (
      <div className="flex max-w-4xl flex-col gap-3">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-16 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="flex max-w-4xl flex-col gap-8">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-status-rose-text/40 bg-status-rose-background px-3 py-2.5 text-body-regular text-status-rose-text"
        >
          {error}
        </div>
      )}

      <section>
        <SectionHeader title="Agents">
          {hub && (
            <Button variant="secondary" size="small" onClick={() => setDeployRelayOpen(true)}>
              Deploy a device under {hub.name}
            </Button>
          )}
          <Button size="small" onClick={() => setDeployOpen(true)}>
            Deploy an agent
          </Button>
        </SectionHeader>
        {agents.length === 0 ? (
          <p className="m-0 text-body-regular text-text-secondary">
            No agents yet. Deploy one to generate credentials and install it on the host you want to monitor.
          </p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {agents.map((a) => (
              <AgentRow
                key={a.id}
                agent={a}
                onSetPrimary={performSetPrimary}
                onDelete={(agent) => setConfirmTarget({ type: "agent", item: agent })}
              />
            ))}
          </ul>
        )}
      </section>

      <section>
        <SectionHeader title="Data sources">
          <Button size="small" onClick={() => setModalSource(null)}>
            Connect data source
          </Button>
        </SectionHeader>
        {sources.length === 0 ? (
          <p className="m-0 text-body-regular text-text-secondary">No sources configured yet.</p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {sources.map((s) => (
              <SourceRow
                key={s.id}
                source={s}
                agents={agents}
                onOpenDetail={setDetailSource}
                onTogglePause={togglePause}
                onEdit={setModalSource}
                onDelete={(source) => setConfirmTarget({ type: "source", item: source })}
              />
            ))}
          </ul>
        )}
      </section>

      <ConfirmModal
        open={!!confirmTarget}
        onClose={() => setConfirmTarget(null)}
        onConfirm={confirmDelete}
        title={confirmTarget?.type === "agent" ? "Delete agent?" : "Delete data source?"}
        message={
          confirmTarget?.type === "agent"
            ? `Delete agent "${confirmTarget.item.name}"? Its logs stay searchable on the Logs page, but stop counting toward the Overview dashboard, which only shows current devices. Any source pointed at it will be unlinked, not deleted.`
            : `Delete "${confirmTarget?.item?.name}"? This can't be undone.`
        }
      />

      <SourceDetailModal
        open={!!detailSource}
        onClose={() => setDetailSource(null)}
        source={detailSource}
        agents={agents}
      />

      <ConnectSourceModal
        open={modalSource !== undefined}
        onClose={() => setModalSource(undefined)}
        onSaved={handleSaved}
        agents={agents}
        sources={sources}
        source={modalSource || null}
      />

      <DeployAgentModal
        open={deployOpen}
        onClose={() => {
          setDeployOpen(false);
          refresh().catch(() => setError("Could not refresh the agent list."));
          refreshScopeAgents();
        }}
        onAgentCreated={() => {
          refresh().catch(() => {});
          refreshScopeAgents();
        }}
      />

      <DeployRelayChildModal
        open={deployRelayOpen}
        hub={hub}
        onClose={() => {
          setDeployRelayOpen(false);
          refresh().catch(() => setError("Could not refresh the agent list."));
          refreshScopeAgents();
        }}
        onChildCreated={() => {
          refresh().catch(() => {});
          refreshScopeAgents();
        }}
      />
    </div>
  );
}
