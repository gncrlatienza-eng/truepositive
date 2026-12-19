import { useEffect, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { deletePlaybook, listPlaybooks, updatePlaybook } from "../../api/playbooks";
import { ErrorBanner } from "../auth/fields";
import ConfirmModal from "../common/ConfirmModal";
import PlaybookFormModal from "./PlaybookFormModal";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import {
  Dropdown,
  DropdownGroup,
  DropdownItem,
  DropdownPopover,
  DropdownTrigger,
} from "@/components/base/dropdown/dropdown";
import { SearchField } from "@/components/base/search-field/search-field";
import { Skeleton } from "@/components/base/skeleton/skeleton";
import { Switch } from "@/components/base/switch/switch";

function triggerSummary(pb) {
  const parts = [];
  if (pb.trigger_conditions?.event_type) parts.push(`event = "${pb.trigger_conditions.event_type}"`);
  if (pb.trigger_conditions?.min_severity) parts.push(`min severity ${pb.trigger_conditions.min_severity}`);
  return parts.length ? parts.join(" · ") : "Any log";
}

function actionSummary(pb) {
  const a = pb.actions || {};
  const active = [];
  if (a.auto_create_incident) active.push("create incident");
  if (a.block_ip) active.push("block IP (logged only)");
  if (a.disable_account) active.push("disable account (logged only)");
  if (a.slack_notify) active.push("Slack notify (logged only)");
  return active.length ? active.join(", ") : "No actions";
}

function PlaybookRow({ playbook: pb, selected, onToggleSelected, onToggleEnabled, onEdit, onDelete }) {
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-xl border border-border-table bg-background-secondary-default p-3">
      <Checkbox aria-label={`Select ${pb.name}`} isSelected={selected} onChange={() => onToggleSelected(pb.id)} />
      <div className={`min-w-0 flex-1 basis-56 ${pb.enabled ? "" : "opacity-60"}`}>
        <div className="truncate text-body-medium text-text-primary">{pb.name}</div>
        <div className="truncate text-body-2-regular text-text-tertiary">When: {triggerSummary(pb)}</div>
        <div className="truncate text-body-2-regular text-text-tertiary">Then: {actionSummary(pb)}</div>
      </div>
      <Switch aria-label={`${pb.name} enabled`} isSelected={pb.enabled} onChange={(on) => onToggleEnabled(pb, on)} />
      <Dropdown>
        <DropdownTrigger
          aria-label={`Actions for ${pb.name}`}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-border-button-default bg-transparent text-text-primary hover:bg-background-secondary-hover"
        >
          <MoreHorizontal size={16} strokeWidth={1.6} aria-hidden="true" />
        </DropdownTrigger>
        <DropdownPopover
          aria-label="Playbook actions"
          placement="bottom end"
          variant="compact"
          className="bui-scope w-[160px]"
        >
          <DropdownGroup>
            <DropdownItem onSelect={() => onEdit(pb)} className="text-text-primary">
              Edit
            </DropdownItem>
            <DropdownItem onSelect={() => onDelete(pb)} className="text-status-rose-text">
              Delete
            </DropdownItem>
          </DropdownGroup>
        </DropdownPopover>
      </Dropdown>
    </li>
  );
}

export default function AutomationTab() {
  const [playbooks, setPlaybooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState(new Set());
  const [modalPb, setModalPb] = useState(undefined); // undefined=closed, null=create, obj=edit
  const [confirmTarget, setConfirmTarget] = useState(null);

  function refresh() {
    return listPlaybooks().then(setPlaybooks);
  }

  useEffect(() => {
    refresh()
      .catch(() => setError("Could not load playbooks. Try refreshing."))
      .finally(() => setLoading(false));
  }, []);

  const filtered = q ? playbooks.filter((pb) => pb.name.toLowerCase().includes(q.toLowerCase())) : playbooks;

  function toggleSelected(id) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleSaved(saved) {
    setPlaybooks((prev) => {
      const exists = prev.some((pb) => pb.id === saved.id);
      return exists ? prev.map((pb) => (pb.id === saved.id ? saved : pb)) : [saved, ...prev];
    });
  }

  async function toggleEnabled(pb, enabled) {
    setError("");
    try {
      const updated = await updatePlaybook(pb.id, { enabled });
      setPlaybooks((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } catch {
      setError("Could not update that playbook.");
    }
  }

  async function performDelete(pb) {
    setError("");
    try {
      await deletePlaybook(pb.id);
      setPlaybooks((prev) => prev.filter((p) => p.id !== pb.id));
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(pb.id);
        return next;
      });
    } catch {
      setError("Could not delete that playbook.");
    }
  }

  async function bulkSetEnabled(enabled) {
    setError("");
    try {
      const updated = await Promise.all([...selected].map((id) => updatePlaybook(id, { enabled })));
      const byId = Object.fromEntries(updated.map((pb) => [pb.id, pb]));
      setPlaybooks((prev) => prev.map((pb) => byId[pb.id] || pb));
      setSelected(new Set());
    } catch {
      setError("Could not update selected playbooks.");
    }
  }

  async function bulkDelete() {
    setError("");
    try {
      await Promise.all([...selected].map((id) => deletePlaybook(id)));
      setPlaybooks((prev) => prev.filter((pb) => !selected.has(pb.id)));
      setSelected(new Set());
    } catch {
      setError("Could not delete selected playbooks.");
    }
  }

  if (loading) {
    return (
      <div className="flex max-w-4xl flex-col gap-2">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-16 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <ErrorBanner>{error}</ErrorBanner>

      <p className="m-0 text-body-regular text-text-secondary">
        A playbook runs automatically when a log matches its trigger. Creating an incident is carried out; blocking an
        IP, disabling an account and Slack notifications are only recorded in the server log for now.
      </p>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchField
          className="min-w-[200px] flex-1 sm:max-w-xs"
          aria-label="Search playbooks"
          placeholder="Search playbooks"
          value={q}
          onChange={setQ}
        />
        <Button size="small" onClick={() => setModalPb(null)}>
          New playbook
        </Button>
      </div>

      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border-table bg-background-secondary-default px-4 py-2.5">
          <span className="text-body-medium text-text-primary">{selected.size} selected</span>
          <Button variant="secondary" size="small" onClick={() => bulkSetEnabled(true)}>
            Enable
          </Button>
          <Button variant="secondary" size="small" onClick={() => bulkSetEnabled(false)}>
            Disable
          </Button>
          <Button variant="secondary" size="small" className="text-status-rose-text" onClick={bulkDelete}>
            Delete
          </Button>
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="m-0 text-body-regular text-text-tertiary">
          {playbooks.length === 0 ? "No playbooks yet." : "No playbooks match."}
        </p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {filtered.map((pb) => (
            <PlaybookRow
              key={pb.id}
              playbook={pb}
              selected={selected.has(pb.id)}
              onToggleSelected={toggleSelected}
              onToggleEnabled={toggleEnabled}
              onEdit={setModalPb}
              onDelete={setConfirmTarget}
            />
          ))}
        </ul>
      )}

      <ConfirmModal
        open={!!confirmTarget}
        onClose={() => setConfirmTarget(null)}
        onConfirm={() => confirmTarget && performDelete(confirmTarget)}
        title="Delete playbook?"
        message={`Delete "${confirmTarget?.name}"? Incidents it already created are kept.`}
      />

      <PlaybookFormModal
        open={modalPb !== undefined}
        onClose={() => setModalPb(undefined)}
        onSaved={handleSaved}
        playbook={modalPb || null}
      />
    </div>
  );
}
