import { useCallback, useEffect, useState } from "react";
import { Filter } from "lucide-react";
import { listIncidents, updateIncident, exportIncidentsCsv } from "../api/incidents";
import { SetupLockOverlay } from "../components/common/SetupLockOverlay";
import IncidentDetailModal from "../components/incidents/IncidentDetailModal";
import { CLOSED_STATUSES, STATUS_CHIP, STATUS_LABEL, riskBand } from "../components/incidents/incidentMeta";
import { formatTimestamp } from "../utils/format";
import { useToast } from "../components/common/Toast";
import { useAuth } from "../context/AuthContext";
import { useIsPhone } from "../hooks/useIsPhone";
import { cx } from "@/utils/cx";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Chip } from "@/components/base/badges/chip";
import { SearchField } from "@/components/base/search-field/search-field";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control/segmented-control";
import { Skeleton } from "@/components/base/skeleton/skeleton";
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from "@/components/base/table/table";

const PAGE_SIZE = 20;
const REFRESH_INTERVAL_MS = 30_000;
const STATUS_TABS = ["all", "open", "investigating", "resolved", "false_positive"];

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

function RiskChip({ score }) {
  const band = riskBand(score);
  return (
    <Chip variant="bold" color={band.chip}>
      {score} · {band.label}
    </Chip>
  );
}

function slaLabel(i) {
  if (CLOSED_STATUSES.has(i.status)) return null;
  return i.sla_breached ? (
    <span className="text-body-2-medium text-status-rose-text">SLA breached</span>
  ) : (
    <span className="text-body-2-regular text-text-tertiary">Within SLA</span>
  );
}

export default function IncidentsPage() {
  const showToast = useToast();
  const { user } = useAuth();
  const isPhone = useIsPhone();
  const [incidents, setIncidents] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [mineOnly, setMineOnly] = useState(false);
  const [slaBreachedOnly, setSlaBreachedOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState(null);
  const [selectedIds, setSelectedIds] = useState(new Set()); // bulk select, current page only
  // Touch targets: 32px on phones, 24px compact on desktop.
  const actionSize = isPhone ? "small" : "xs";

  const refresh = useCallback(
    (silent = false) => {
      if (!silent) setLoading(true);
      const params = { limit: PAGE_SIZE, offset: page * PAGE_SIZE };
      if (q) params.q = q;
      if (status) params.status = status;
      if (mineOnly && user) params.assignee_id = user.id;
      return listIncidents(params)
        .then((data) => {
          // Client-side SLA breach filter: the backend doesn't expose it as a
          // query param yet (same pattern as mineOnly).
          const items = slaBreachedOnly ? data.items.filter((i) => i.sla_breached) : data.items;
          setIncidents(items);
          setTotal(slaBreachedOnly ? items.length : data.total);
        })
        .finally(() => {
          if (!silent) setLoading(false);
        });
    },
    [q, status, mineOnly, slaBreachedOnly, user, page],
  );

  useEffect(() => {
    refresh().catch(() => showToast("Could not load incidents.", "error"));
    setSelectedIds(new Set());

    const interval = setInterval(() => {
      refresh(true).catch(() => {});
    }, REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [refresh, showToast]);

  async function bulkResolve() {
    try {
      const updated = await Promise.all([...selectedIds].map((id) => updateIncident(id, { status: "resolved" })));
      const byId = Object.fromEntries(updated.map((i) => [i.id, i]));
      setIncidents((prev) => prev.map((i) => byId[i.id] || i));
      setSelectedIds(new Set());
    } catch {
      showToast("Could not resolve selected incidents.", "error");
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
      await exportIncidentsCsv(params);
    } catch {
      showToast("Could not export incidents.", "error");
    }
  }

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const allSelected = incidents.length > 0 && incidents.every((i) => selectedIds.has(i.id));

  const filterControls = (
    <>
      <StatusTabs value={status} onChange={setFilter(setStatus)} />
      <Checkbox isSelected={mineOnly} onChange={setFilter(setMineOnly)}>
        Assigned to me
      </Checkbox>
      <Checkbox isSelected={slaBreachedOnly} onChange={setFilter(setSlaBreachedOnly)}>
        SLA breached
      </Checkbox>
    </>
  );

  return (
    <SetupLockOverlay variant="compact">
      {({ agentOfflineOnly }) => (
        <div className="bui-scope flex min-h-0 flex-1 flex-col overflow-hidden">
          <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-separator-border px-4 pt-6 pb-5 sm:px-6">
            <div className="min-w-0">
              <h1 className="text-title-1-semibold text-text-primary">Incidents</h1>
              {!loading && (
                <p className="mt-1 text-body-regular text-text-secondary">
                  {total.toLocaleString()} {total === 1 ? "incident" : "incidents"}
                </p>
              )}
            </div>
            <Button variant="secondary" size="small" onClick={handleExport}>
              Export CSV
            </Button>
          </header>

          {/* While the agent is offline the data is stale; it loses its colour
              (grayscale only, so text keeps its contrast). */}
          <div
            className={cx(
              "flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pt-5 pb-8 transition-[filter] duration-200 sm:px-6",
              agentOfflineOnly && "grayscale-[65%]",
            )}
          >
            <div className="flex flex-wrap items-center gap-3">
              <SearchField
                className="min-w-[200px] flex-1 sm:max-w-sm"
                placeholder="Search incidents"
                aria-label="Search incidents"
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
            </div>
            {isPhone && showFilters && (
              <div className="flex flex-col items-start gap-3 overflow-x-auto">{filterControls}</div>
            )}

            {selectedIds.size > 0 && (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border-table bg-background-secondary-default px-4 py-2.5">
                <span className="text-body-medium text-text-primary">{selectedIds.size} selected</span>
                <Button variant="secondary" size={actionSize} onClick={bulkResolve}>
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
              ) : incidents.length === 0 ? (
                <p className="py-10 text-center text-body-regular text-text-tertiary">
                  No incidents match these filters.
                </p>
              ) : isPhone ? (
                <ul className="m-0 flex list-none flex-col p-0">
                  {incidents.map((i) => (
                    <li key={i.id} className="border-b border-border-table last:border-b-0">
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelected(i)}
                        onKeyDown={(e) => e.key === "Enter" && setSelected(i)}
                        className="flex cursor-pointer flex-col gap-2 px-4 py-3 outline-none hover:bg-background-secondary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                      >
                        <div className="flex items-center gap-2">
                          <RiskChip score={i.risk_score} />
                          <Chip variant="bold" color={STATUS_CHIP[i.status] ?? "neutral"}>
                            {STATUS_LABEL[i.status] ?? i.status}
                          </Chip>
                        </div>
                        <span className="text-body-medium text-text-primary">{i.title}</span>
                        <span className="text-body-2-regular text-text-tertiary">
                          {formatTimestamp(i.created_at)} · {i.alert_count} {i.alert_count === 1 ? "alert" : "alerts"}
                        </span>
                        {slaLabel(i)}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <Table
                  aria-label="Incidents"
                  size="sm"
                  className="tp-quiet-table"
                  onRowAction={(key) => setSelected(incidents.find((i) => i.id === key) ?? null)}
                >
                  <TableHeader>
                    <TableColumn id="select">
                      <span onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          slot={null}
                          aria-label="Select all incidents on this page"
                          isSelected={allSelected}
                          onChange={(on) => setSelectedIds(on ? new Set(incidents.map((i) => i.id)) : new Set())}
                        />
                      </span>
                    </TableColumn>
                    <TableColumn id="risk">Risk</TableColumn>
                    <TableColumn id="title" isRowHeader>
                      Incident
                    </TableColumn>
                    <TableColumn id="status">Status</TableColumn>
                    <TableColumn id="sla">SLA</TableColumn>
                  </TableHeader>
                  <TableBody items={incidents}>
                    {(i) => (
                      <TableRow id={i.id} className="cursor-pointer hover:bg-background-secondary-hover">
                        <TableCell>
                          <span {...stopRowPress}>
                            <Checkbox
                              slot={null}
                              aria-label={`Select ${i.title}`}
                              isSelected={selectedIds.has(i.id)}
                              onChange={(on) => toggleSelected(i.id, on)}
                            />
                          </span>
                        </TableCell>
                        <TableCell>
                          <RiskChip score={i.risk_score} />
                        </TableCell>
                        <TableCell>
                          <span className="block max-w-[560px] truncate font-medium text-text-primary" title={i.title}>
                            {i.title}
                          </span>
                          <span className="block truncate text-text-tertiary">
                            {formatTimestamp(i.created_at)} · {i.alert_count} {i.alert_count === 1 ? "alert" : "alerts"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Chip variant="bold" color={STATUS_CHIP[i.status] ?? "neutral"}>
                            {STATUS_LABEL[i.status] ?? i.status}
                          </Chip>
                        </TableCell>
                        <TableCell>{slaLabel(i)}</TableCell>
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

          <IncidentDetailModal
            open={!!selected}
            onClose={() => setSelected(null)}
            incident={selected}
            onUpdate={(updated) => {
              setIncidents((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
              setSelected(updated);
            }}
          />
        </div>
      )}
    </SetupLockOverlay>
  );
}
