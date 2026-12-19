import { useEffect, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { createRule, deleteRule, listRules, updateRule } from "../../api/alerts";
import ConfirmModal from "../common/ConfirmModal";
import { ErrorBanner } from "../auth/fields";
import RuleFormModal from "../rules/RuleFormModal";
import { SEVERITY_CHIP } from "../overview/OverviewCard";
import { severityLabel } from "../../utils/severity";
import { Section } from "../common/DrawerParts";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Chip } from "@/components/base/badges/chip";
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

const STARTER_RULES = [
  {
    name: "Repeated failed logons",
    why: "Failed logon attempts are usually the first thing a SOC analyst checks for brute-force or password-spray attempts.",
    event_type: "An account failed to log on",
    min_severity: "medium",
    severity: "high",
  },
  {
    name: "New privileged logon",
    why: "Special privileges granted to a logon session can signal privilege escalation after a compromise.",
    event_type: "Special privileges assigned to new logon",
    min_severity: "medium",
    severity: "critical",
  },
  {
    name: "PowerShell script block logged",
    why: "Attackers commonly use PowerShell to run obfuscated or encoded commands once they have a foothold.",
    event_type: "PowerShell script block logged",
    min_severity: "medium",
    severity: "high",
  },
  {
    name: "Network share accessed",
    why: "Unusual access to network shares can indicate lateral movement or data staging before exfiltration.",
    event_type: "A network share object was accessed",
    min_severity: "medium",
    severity: "medium",
  },
];

function StarterRuleRow({ starter: s, adding, onAdd }) {
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-border-table p-3">
      <Chip variant="bold" color={SEVERITY_CHIP[s.severity] ?? "neutral"}>
        {severityLabel(s.severity)}
      </Chip>
      <div className="min-w-0 flex-1 basis-56">
        <div className="text-body-medium text-text-primary">{s.name}</div>
        <div className="text-body-2-regular text-text-tertiary">{s.why}</div>
      </div>
      <Button variant="secondary" size="small" disabled={adding} onClick={() => onAdd(s)}>
        {adding ? "Adding…" : "Add this rule"}
      </Button>
    </li>
  );
}

function RuleRow({ rule: r, selected, onToggleSelected, onToggleEnabled, onEdit, onDelete }) {
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-xl border border-border-table bg-background-secondary-default p-3">
      <Checkbox aria-label={`Select ${r.name}`} isSelected={selected} onChange={() => onToggleSelected(r.id)} />
      <Chip variant="bold" color={SEVERITY_CHIP[r.severity] ?? "neutral"}>
        {severityLabel(r.severity)}
      </Chip>
      <div className={`min-w-0 flex-1 basis-56 ${r.enabled ? "" : "opacity-60"}`}>
        <div className="flex flex-wrap items-center gap-2 text-body-medium text-text-primary">
          <span className="truncate">{r.name}</span>
          {r.mitre_technique && (
            <Chip variant="bold" color="neutral">
              {r.mitre_technique.split("—")[0].trim()}
            </Chip>
          )}
        </div>
        <div className="truncate text-body-2-regular text-text-tertiary">
          {r.conditions?.event_type ? `event type: ${r.conditions.event_type}` : "any event"}
          {r.conditions?.min_severity && ` · min severity ${severityLabel(r.conditions.min_severity)}`}
        </div>
      </div>
      <Switch aria-label={`${r.name} enabled`} isSelected={r.enabled} onChange={(on) => onToggleEnabled(r, on)} />
      <Dropdown>
        <DropdownTrigger
          aria-label={`Actions for ${r.name}`}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-border-button-default bg-transparent text-text-primary hover:bg-background-secondary-hover"
        >
          <MoreHorizontal size={16} strokeWidth={1.6} aria-hidden="true" />
        </DropdownTrigger>
        <DropdownPopover
          aria-label="Rule actions"
          placement="bottom end"
          variant="compact"
          className="bui-scope w-[160px]"
        >
          <DropdownGroup>
            <DropdownItem onSelect={() => onEdit(r)} className="text-text-primary">
              Edit
            </DropdownItem>
            <DropdownItem onSelect={() => onDelete(r)} className="text-status-rose-text">
              Delete
            </DropdownItem>
          </DropdownGroup>
        </DropdownPopover>
      </Dropdown>
    </li>
  );
}

export default function RulesTab() {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [modalRule, setModalRule] = useState(undefined); // undefined = closed, null = create, object = edit
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [selected, setSelected] = useState(new Set());
  const [addingStarter, setAddingStarter] = useState(null);

  function refresh() {
    return listRules().then(setRules);
  }

  useEffect(() => {
    refresh()
      .catch(() => setError("Could not load rules. Try refreshing."))
      .finally(() => setLoading(false));
  }, []);

  const filtered = q ? rules.filter((r) => r.name.toLowerCase().includes(q.toLowerCase())) : rules;

  function toggleSelected(id) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleSaved(saved) {
    setRules((prev) => {
      const exists = prev.some((r) => r.id === saved.id);
      return exists ? prev.map((r) => (r.id === saved.id ? saved : r)) : [saved, ...prev];
    });
  }

  async function toggleEnabled(rule, enabled) {
    setError("");
    try {
      const updated = await updateRule(rule.id, { enabled });
      setRules((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    } catch {
      setError("Could not update that rule.");
    }
  }

  async function performDelete(rule) {
    setError("");
    try {
      await deleteRule(rule.id);
      setRules((prev) => prev.filter((r) => r.id !== rule.id));
    } catch {
      setError("Could not delete that rule.");
    }
  }

  async function bulkSetEnabled(enabled) {
    setError("");
    try {
      const updated = await Promise.all([...selected].map((id) => updateRule(id, { enabled })));
      const byId = Object.fromEntries(updated.map((r) => [r.id, r]));
      setRules((prev) => prev.map((r) => byId[r.id] || r));
      setSelected(new Set());
    } catch {
      setError("Could not update the selected rules.");
    }
  }

  async function bulkDelete() {
    setError("");
    try {
      await Promise.all([...selected].map((id) => deleteRule(id)));
      setRules((prev) => prev.filter((r) => !selected.has(r.id)));
      setSelected(new Set());
    } catch {
      setError("Could not delete the selected rules.");
    }
  }

  async function addStarterRule(starter) {
    setError("");
    setAddingStarter(starter.name);
    try {
      const saved = await createRule({
        name: starter.name,
        description: starter.why,
        conditions: { event_type: starter.event_type, min_severity: starter.min_severity },
        severity: starter.severity,
        enabled: true,
      });
      handleSaved(saved);
    } catch {
      setError(`Could not add "${starter.name}".`);
    } finally {
      setAddingStarter(null);
    }
  }

  if (loading) {
    return (
      <div className="flex max-w-4xl flex-col gap-2">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-14 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  const addedNames = new Set(rules.map((r) => r.name));
  const suggestions = STARTER_RULES.filter((s) => !addedNames.has(s.name));

  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <ErrorBanner>{error}</ErrorBanner>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchField
          className="min-w-[200px] flex-1 sm:max-w-xs"
          aria-label="Search rules"
          placeholder="Search rules"
          value={q}
          onChange={setQ}
        />
        <Button size="small" onClick={() => setModalRule(null)}>
          New rule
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
        <p className="m-0 text-body-regular text-text-secondary">No rules match.</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {filtered.map((r) => (
            <RuleRow
              key={r.id}
              rule={r}
              selected={selected.has(r.id)}
              onToggleSelected={toggleSelected}
              onToggleEnabled={toggleEnabled}
              onEdit={setModalRule}
              onDelete={setConfirmTarget}
            />
          ))}
        </ul>
      )}

      {suggestions.length > 0 && (
        <Section title="Suggested rules" count={suggestions.length} defaultOpen={rules.length === 0}>
          <p className="m-0 mb-3 text-body-2-regular text-text-secondary">
            New to detection rules? Start with a few common ones. You can edit or delete any of them later.
          </p>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {suggestions.map((s) => (
              <StarterRuleRow key={s.name} starter={s} adding={addingStarter === s.name} onAdd={addStarterRule} />
            ))}
          </ul>
        </Section>
      )}

      <ConfirmModal
        open={!!confirmTarget}
        onClose={() => setConfirmTarget(null)}
        onConfirm={() => confirmTarget && performDelete(confirmTarget)}
        title="Delete rule?"
        message={`Delete "${confirmTarget?.name}"? Alerts it already created are kept, just detached from the rule.`}
      />

      <RuleFormModal
        open={modalRule !== undefined}
        onClose={() => setModalRule(undefined)}
        onSaved={handleSaved}
        rule={modalRule || null}
      />
    </div>
  );
}
