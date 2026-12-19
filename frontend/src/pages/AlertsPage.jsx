import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Filter, X } from "lucide-react";
import { exportAlertsCsv, listAlerts, listRules, updateAlert } from "../api/alerts";
import { SetupLockOverlay } from "../components/common/SetupLockOverlay";
import AlertDetailModal from "../components/alerts/AlertDetailModal";
import { NEXT_LABEL, NEXT_STATUS, STATUS_LABEL } from "../components/alerts/alertMeta";
import { SEVERITY_CHIP, STATUS_CHIP } from "../components/overview/OverviewCard";
import { formatTimestamp } from "../utils/format";
import { severityLabel } from "../utils/severity";
import { useToast } from "../components/common/Toast";
import { useAuth } from "../context/AuthContext";
import { useScope } from "../context/ScopeContext";
import { useIsPhone } from "../hooks/useIsPhone";
import { cx } from "@/utils/cx";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Chip } from "@/components/base/badges/chip";
import { SearchField } from "@/components/base/search-field/search-field";
import { Select, SelectItem } from "@/components/base/select/select";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control/segmented-control";
import { Skeleton } from "@/components/base/skeleton/skeleton";
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from "@/components/base/table/table";

const PAGE_SIZE = 20;
const REFRESH_INTERVAL_MS = 30_000;
const STATUS_TABS = ["all", "open", "ack", "escalated", "resolved"];
const SEVERITIES = ["critical", "high", "medium", "ok"];

// Presses on controls inside a clickable row must not open the row.
const stopRowPress = {
  onPointerDown: (e) => e.stopPropagation(),
  onPointerUp: (e) => e.stopPropagation(),
  onMouseDown: (e) => e.stopPropagation(),
  onClick: (e) => e.stopPropagation(),
  onKeyDown: (e) => e.stopPropagation(),
};

function StatusTabs({ value, onChange }) {
  return (
    <SegmentedControl
      aria-label="Status"
      selectedKeys={[value || "all"]}
      onSelectionChange={(keys) => {
        const next = [...keys][0];
        if (next) onChange(next === "all" ? "" : next);
      }}
    >
      {STATUS_TABS.map((s) => (
        <SegmentedControlItem key={s} id={s}>
          {s === "all" ? "All" : STATUS_LABEL[s]}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}

function SeveritySelect({ value, onChange }) {
  return (
    <Select
      aria-label="Severity"
      className="w-40"
      selectedKey={value || "all"}
      onSelectionChange={(key) => onChange(key === "all" ? "" : String(key))}
    >
      <SelectItem id="all">All severities</SelectItem>
      {SEVERITIES.map((s) => (
        <SelectItem key={s} id={s}>
          {severityLabel(s)}
        </SelectItem>
      ))}
    </Select>
  );
}

export default function AlertsPage() {
  const showToast = useToast();
  const { user } = useAuth();
  const { scope } = useScope();
  const isPhone = useIsPhone();
  // Touch targets: 32px on phones, 24px compact on desktop.
  const actionSize = isPhone ? "small" : "xs";
  const scopedAgentId = scope.mode === "agent" ? scope.agentId : undefined;
  const [rules, setRules] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  // Deep-linked from the topbar's global search (?q=...); read once, not kept
  // in sync (see LogsPage.jsx).
  const [q, setQ] = useState(() => searchParams.get("q") || "");
  const [status, setStatus] = useState("");
  const [severity, setSeverity] = useState("");
  const [ruleId, setRuleId] = useState("");
  const [mineOnly, setMineOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  // Server-side pagination (see LogsPage.jsx's PAGE_SIZE comment).
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState(null);
  // Bulk select covers the current page only: a Set of alert ids.
  const [selectedIds, setSelectedIds] = useState(new Set());

  const ruleNameById = Object.fromEntries(rules.map((r) => [r.id, r.name]));
  const ruleById = Object.fromEntries(rules.map((r) => [r.id, r]));

  const refresh = useCallback(
    (silent = false) => {
      if (!silent) setLoading(true);
      const params = { limit: PAGE_SIZE, offset: page * PAGE_SIZE };
      if (q) params.q = q;
      if (status) params.status = status;
      if (severity) params.severity = severity;
      if (ruleId) params.rule_id = ruleId;
      if (mineOnly && user) params.assignee_id = user.id;
      if (scopedAgentId) params.agent_id = scopedAgentId;
      return listAlerts(params)
        .then((data) => {
          setAlerts(data.items);
          setTotal(data.total);
        })
        .finally(() => {
          if (!silent) setLoading(false);
        });
    },
    [q, status, severity, ruleId, mineOnly, user, page, scopedAgentId],
  );

  useEffect(() => {
    listRules()
      .then(setRules)
      .catch(() => {});
  }, []);

  useEffect(() => {
    setPage(0);
  }, [scopedAgentId]);

  useEffect(() => {
    refresh().catch(() => showToast("Could not load alerts.", "error"));
    setSelectedIds(new Set());

    // Silent background refresh, so a new critical alert shows up during
    // active triage without a manual reload.
    const interval = setInterval(() => {
      refresh(true).catch(() => {});
    }, REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [refresh, showToast]);

  async function applyUpdate(alertId, payload) {
    try {
      const updated = await updateAlert(alertId, payload);
      setAlerts((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setSelected((prev) => (prev && prev.id === updated.id ? updated : prev));
    } catch {
      showToast("Could not update that alert.", "error");
    }
  }

  // Fires the single-item PATCH in parallel for each selected id, as
  // RulesTab.jsx's bulk actions do, rather than adding a bulk endpoint.
  async function bulkSetStatus(newStatus) {
    const ids = [...selectedIds];
    try {
      const updated = await Promise.all(ids.map((id) => updateAlert(id, { status: newStatus })));
      const byId = Object.fromEntries(updated.map((a) => [a.id, a]));
      setAlerts((prev) => prev.map((a) => byId[a.id] || a));
      setSelectedIds(new Set());
    } catch {
      showToast("Could not update the selected alerts.", "error");
    }
  }

  function toggleSelected(id, on) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function setFilter(setter) {
    return (value) => {
      setter(value);
      setPage(0);
    };
  }

  async function handleExport() {
    try {
      const params = {};
      if (q) params.q = q;
      if (status) params.status = status;
      if (severity) params.severity = severity;
      if (ruleId) params.rule_id = ruleId;
      if (mineOnly && user) params.assignee_id = user.id;
      if (scopedAgentId) params.agent_id = scopedAgentId;
      await exportAlertsCsv(params);
    } catch {
      showToast("Could not export alerts.", "error");
    }
  }

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const allSelected = alerts.length > 0 && alerts.every((a) => selectedIds.has(a.id));

  const filterControls = (
    <>
      <StatusTabs value={status} onChange={setFilter(setStatus)} />
      <SeveritySelect value={severity} onChange={setFilter(setSeverity)} />
      <Checkbox isSelected={mineOnly} onChange={setFilter(setMineOnly)}>
        Assigned to me
      </Checkbox>
    </>
  );

  return (
    <SetupLockOverlay variant="compact">
      {({ agentOfflineOnly }) => (
        <div className="bui-scope flex min-h-0 flex-1 flex-col overflow-hidden">
          <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-separator-border px-4 pt-6 pb-5 sm:px-6">
            <div className="min-w-0">
              <h1 className="text-title-1-semibold text-text-primary">Alerts</h1>
              {!loading && (
                <p className="mt-1 text-body-regular text-text-secondary">
                  {total.toLocaleString()} {total === 1 ? "alert" : "alerts"}
                </p>
              )}
            </div>
            <Button variant="secondary" size="small" onClick={handleExport}>
              Export CSV
            </Button>
          </header>

          <div
            className={cx(
              "flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pt-5 pb-8 transition-[opacity,filter] duration-200 sm:px-6",
              agentOfflineOnly && "grayscale-[65%]",
            )}
          >
            <div className="flex flex-wrap items-center gap-3">
              <SearchField
                className="min-w-[200px] flex-1 sm:max-w-sm"
                placeholder="Search alerts"
                aria-label="Search alerts"
                value={q}
                onChange={setFilter(setQ)}
              />
              {isPhone ? (
                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={Filter}
                  aria-expanded={showFilters}
                  onClick={() => setShowFilters((v) => !v)}
                >
                  Filters
                </Button>
              ) : (
                filterControls
              )}
              {ruleId && (
                <button
                  type="button"
                  onClick={() => setFilter(setRuleId)("")}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border-button-default bg-transparent px-3 py-1 text-body-2-medium text-text-primary outline-none hover:bg-background-secondary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                >
                  Rule: {ruleNameById[ruleId] || "selected"}
                  <X size={14} strokeWidth={1.6} aria-hidden="true" />
                  <span className="sr-only">Clear rule filter</span>
                </button>
              )}
            </div>
            {isPhone && showFilters && (
              <div className="flex flex-col items-start gap-3 overflow-x-auto">{filterControls}</div>
            )}

            {selectedIds.size > 0 && (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border-table bg-background-secondary-default px-4 py-2.5">
                <span className="text-body-medium text-text-primary">{selectedIds.size} selected</span>
                <Button variant="secondary" size={actionSize} onClick={() => bulkSetStatus("ack")}>
                  Acknowledge
                </Button>
                <Button variant="secondary" size={actionSize} onClick={() => bulkSetStatus("escalated")}>
                  Escalate
                </Button>
                <Button variant="secondary" size={actionSize} onClick={() => bulkSetStatus("resolved")}>
                  Resolve
                </Button>
              </div>
            )}

            <section className="min-w-0 overflow-x-auto rounded-2xl border border-border-table bg-background-secondary-default">
              {loading ? (
                <div className="flex flex-col gap-3 p-5">
                  <Skeleton className="h-10 w-full rounded-lg" />
                  <Skeleton className="h-10 w-full rounded-lg" />
                  <Skeleton className="h-10 w-full rounded-lg" />
                </div>
              ) : alerts.length === 0 ? (
                <p className="py-10 text-center text-body-regular text-text-tertiary">No alerts match these filters.</p>
              ) : isPhone ? (
                <ul className="m-0 flex list-none flex-col p-0">
                  {alerts.map((a) => (
                    <li key={a.id} className="border-b border-border-table last:border-b-0">
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelected(a)}
                        onKeyDown={(e) => e.key === "Enter" && setSelected(a)}
                        className="flex cursor-pointer flex-col gap-2 px-4 py-3 outline-none hover:bg-background-secondary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                      >
                        <div className="flex items-center gap-2">
                          <Chip variant="bold" color={SEVERITY_CHIP[a.severity] ?? "neutral"}>
                            {severityLabel(a.severity)}
                          </Chip>
                          <Chip variant="bold" color={STATUS_CHIP[a.status] ?? "neutral"}>
                            {STATUS_LABEL[a.status] ?? a.status}
                          </Chip>
                        </div>
                        <span className="text-body-medium text-text-primary">{a.title}</span>
                        <span className="text-body-2-regular text-text-tertiary">
                          {formatTimestamp(a.created_at)}
                          {a.rule_id && ruleNameById[a.rule_id] ? ` · ${ruleNameById[a.rule_id]}` : ""}
                        </span>
                        {NEXT_STATUS[a.status] && (
                          <span className="self-start" {...stopRowPress}>
                            <Button
                              variant="secondary"
                              size={actionSize}
                              onClick={() => applyUpdate(a.id, { status: NEXT_STATUS[a.status] })}
                            >
                              {NEXT_LABEL[a.status]}
                            </Button>
                          </span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <Table
                  aria-label="Alerts"
                  size="sm"
                  className="tp-quiet-table"
                  onRowAction={(key) => setSelected(alerts.find((a) => a.id === key) ?? null)}
                >
                  <TableHeader>
                    <TableColumn id="select">
                      <span onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          slot={null}
                          aria-label="Select all alerts on this page"
                          isSelected={allSelected}
                          onChange={(on) => setSelectedIds(on ? new Set(alerts.map((a) => a.id)) : new Set())}
                        />
                      </span>
                    </TableColumn>
                    <TableColumn id="severity">Severity</TableColumn>
                    <TableColumn id="title" isRowHeader>
                      Alert
                    </TableColumn>
                    <TableColumn id="status">Status</TableColumn>
                    <TableColumn id="actions">
                      <span className="sr-only">Actions</span>
                    </TableColumn>
                  </TableHeader>
                  <TableBody items={alerts}>
                    {(a) => (
                      <TableRow id={a.id} className="group cursor-pointer hover:bg-background-secondary-hover">
                        <TableCell>
                          <span {...stopRowPress}>
                            <Checkbox
                              slot={null}
                              aria-label={`Select ${a.title}`}
                              isSelected={selectedIds.has(a.id)}
                              onChange={(on) => toggleSelected(a.id, on)}
                            />
                          </span>
                        </TableCell>
                        <TableCell>
                          <Chip variant="bold" color={SEVERITY_CHIP[a.severity] ?? "neutral"}>
                            {severityLabel(a.severity)}
                          </Chip>
                        </TableCell>
                        <TableCell>
                          <span className="block max-w-[560px] truncate font-medium text-text-primary" title={a.title}>
                            {a.title}
                          </span>
                          <span className="block truncate text-text-tertiary">
                            {formatTimestamp(a.created_at)}
                            {a.rule_id && ruleNameById[a.rule_id] ? ` · ${ruleNameById[a.rule_id]}` : ""}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Chip variant="bold" color={STATUS_CHIP[a.status] ?? "neutral"}>
                            {STATUS_LABEL[a.status] ?? a.status}
                          </Chip>
                        </TableCell>
                        <TableCell>
                          {NEXT_STATUS[a.status] && (
                            <span
                              className="flex justify-end opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 pointer-coarse:opacity-100"
                              {...stopRowPress}
                            >
                              <Button
                                variant="secondary"
                                size={actionSize}
                                onClick={() => applyUpdate(a.id, { status: NEXT_STATUS[a.status] })}
                              >
                                {NEXT_LABEL[a.status]}
                              </Button>
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
              {!loading && pageCount > 1 && (
                <footer className="flex items-center justify-between gap-3 border-t border-border-table px-4 py-3">
                  <span className="text-body-2-regular text-text-tertiary">
                    Page {page + 1} of {pageCount}
                  </span>
                  <span className="flex gap-2">
                    <Button
                      variant="secondary"
                      size={actionSize}
                      disabled={page === 0}
                      onClick={() => setPage(page - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="secondary"
                      size={actionSize}
                      disabled={page + 1 >= pageCount}
                      onClick={() => setPage(page + 1)}
                    >
                      Next
                    </Button>
                  </span>
                </footer>
              )}
            </section>
          </div>

          <AlertDetailModal
            open={!!selected}
            onClose={() => setSelected(null)}
            alert={selected}
            ruleName={selected?.rule_id ? ruleNameById[selected.rule_id] : null}
            eventType={selected?.rule_id ? ruleById[selected.rule_id]?.conditions?.event_type : null}
            mitreTechnique={selected?.rule_id ? ruleById[selected.rule_id]?.mitre_technique : null}
            onUpdate={(payload) => selected && applyUpdate(selected.id, payload)}
            onFilterByRule={setFilter(setRuleId)}
          />
        </div>
      )}
    </SetupLockOverlay>
  );
}
