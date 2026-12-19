import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Filter, X } from "lucide-react";
import { exportLogsCsv, listLogs } from "../api/logs";
import { listSources } from "../api/sources";
import { useScope } from "../context/ScopeContext";
import { SetupLockOverlay } from "../components/common/SetupLockOverlay";
import LogDetailModal from "../components/logs/LogDetailModal";
import { SEVERITY_CHIP } from "../components/overview/OverviewCard";
import { formatTimestamp } from "../utils/format";
import { severityLabel } from "../utils/severity";
import { useToast } from "../components/common/Toast";
import { useIsPhone } from "../hooks/useIsPhone";
import { cx } from "@/utils/cx";
import { Button } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import { SearchField } from "@/components/base/search-field/search-field";
import { Select, SelectItem } from "@/components/base/select/select";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control/segmented-control";
import { Skeleton } from "@/components/base/skeleton/skeleton";
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from "@/components/base/table/table";

const PAGE_SIZE = 20;
const REFRESH_INTERVAL_MS = 30_000;
const SEVERITIES = ["critical", "high", "medium", "ok"];

const HOUR_FILTERS = [
  { key: "all", label: "All time", hours: null },
  { key: "1h", label: "1h", hours: 1 },
  { key: "24h", label: "24h", hours: 24 },
  { key: "7d", label: "7d", hours: 24 * 7 },
];

function sinceFor(hours) {
  if (!hours) return undefined;
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function WindowTabs({ value, onChange }) {
  return (
    <SegmentedControl
      aria-label="Time window"
      selectedKeys={[value]}
      onSelectionChange={(keys) => {
        const next = [...keys][0];
        if (next) onChange(next);
      }}
    >
      {HOUR_FILTERS.map((h) => (
        <SegmentedControlItem key={h.key} id={h.key}>
          {h.label}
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

function SourceSelect({ value, sources, onChange }) {
  return (
    <Select
      aria-label="Source"
      className="w-48"
      selectedKey={value || "all"}
      onSelectionChange={(key) => onChange(key === "all" ? "" : String(key))}
    >
      <SelectItem id="all">All sources</SelectItem>
      {sources.map((s) => (
        <SelectItem key={s.id} id={s.id}>
          {s.name}
        </SelectItem>
      ))}
    </Select>
  );
}

export default function LogsPage() {
  const showToast = useToast();
  const { scope } = useScope();
  const isPhone = useIsPhone();
  const scopedAgentId = scope.mode === "agent" ? scope.agentId : undefined;
  const [sources, setSources] = useState([]);
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  // Deep-linked from the topbar's global search (?q=...) — read once on
  // mount as the initial value, not synced continuously, so typing in this
  // page's own search box afterward doesn't fight the URL.
  const [q, setQ] = useState(() => searchParams.get("q") || "");
  const [severity, setSeverity] = useState("");
  const [sourceId, setSourceId] = useState("");
  const [hourFilter, setHourFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  // Set from the log window's "View ±Nm window" action — a contextual
  // since/until pair that overrides hourFilter's presets while active, so
  // "what else happened right around this event" doesn't require rebuilding
  // filters by hand. Cleared with the chip's own close button.
  const [customWindow, setCustomWindow] = useState(null);
  // Real server-side pagination, not a client-side slice of a capped fetch.
  // Every filter change below resets this back to page 0.
  const [page, setPage] = useState(0);
  const [selectedLog, setSelectedLog] = useState(null);
  // Touch targets: 32px on phones, 24px compact on desktop.
  const actionSize = isPhone ? "small" : "xs";

  const sourceNameById = Object.fromEntries(sources.map((s) => [s.id, s.name]));

  const filterParams = useCallback(() => {
    const params = {};
    if (q) params.q = q;
    if (severity) params.severity = severity;
    if (sourceId) params.source_id = sourceId;
    if (scopedAgentId) params.agent_id = scopedAgentId;
    if (customWindow) {
      params.since = customWindow.since;
      params.until = customWindow.until;
    } else {
      const since = sinceFor(HOUR_FILTERS.find((h) => h.key === hourFilter)?.hours);
      if (since) params.since = since;
    }
    return params;
  }, [q, severity, sourceId, hourFilter, customWindow, scopedAgentId]);

  const refresh = useCallback(
    (silent = false) => {
      if (!silent) setLoading(true);
      const params = { ...filterParams(), limit: PAGE_SIZE, offset: page * PAGE_SIZE, sort: "timestamp_desc" };
      return listLogs(params)
        .then((data) => {
          setLogs(data.items);
          setTotal(data.total);
        })
        .finally(() => {
          if (!silent) setLoading(false);
        });
    },
    [filterParams, page],
  );

  useEffect(() => {
    listSources()
      .then(setSources)
      .catch(() => {});
  }, []);

  useEffect(() => {
    setPage(0);
  }, [scopedAgentId]);

  useEffect(() => {
    refresh().catch(() => showToast("Could not load logs.", "error"));

    // Silent background refresh, so logs arriving mid-investigation show up
    // without a manual reload.
    const interval = setInterval(() => {
      refresh(true).catch(() => {});
    }, REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [refresh, showToast]);

  function setFilter(setter) {
    return (value) => {
      setter(value);
      setPage(0);
    };
  }

  function handleFilterBySource(newSourceId) {
    setCustomWindow(null);
    setSourceId(newSourceId);
    setPage(0);
  }

  function handleFilterByWindow(timestamp, windowMinutes) {
    const center = new Date(timestamp).getTime();
    const spanMs = windowMinutes * 60 * 1000;
    setCustomWindow({
      since: new Date(center - spanMs).toISOString(),
      until: new Date(center + spanMs).toISOString(),
      label: `±${windowMinutes}m around ${formatTimestamp(timestamp)}`,
    });
    setPage(0);
  }

  async function handleExport() {
    try {
      await exportLogsCsv(filterParams());
    } catch {
      showToast("Could not export logs.", "error");
    }
  }

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const filterControls = (
    <>
      {customWindow ? (
        <button
          type="button"
          onClick={() => setFilter(setCustomWindow)(null)}
          className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border border-border-button-default bg-transparent px-3 py-1 text-body-2-medium text-text-primary outline-none hover:bg-background-secondary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
        >
          {customWindow.label}
          <X size={14} strokeWidth={1.6} aria-hidden="true" />
          <span className="sr-only">Clear time window</span>
        </button>
      ) : (
        <WindowTabs value={hourFilter} onChange={setFilter(setHourFilter)} />
      )}
      <SeveritySelect value={severity} onChange={setFilter(setSeverity)} />
      <SourceSelect value={sourceId} sources={sources} onChange={setFilter(setSourceId)} />
    </>
  );

  return (
    <SetupLockOverlay variant="compact">
      {({ agentOfflineOnly }) => (
        <div className="bui-scope flex min-h-0 flex-1 flex-col overflow-hidden">
          <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-separator-border px-4 pt-6 pb-5 sm:px-6">
            <div className="min-w-0">
              <h1 className="text-title-1-semibold text-text-primary">Logs</h1>
              {!loading && (
                <p className="mt-1 text-body-regular text-text-secondary">
                  {total.toLocaleString()} {total === 1 ? "log" : "logs"}
                </p>
              )}
            </div>
            <Button variant="secondary" size="small" onClick={handleExport}>
              Export CSV
            </Button>
          </header>

          {/* While the agent is offline the feed is stale; it loses its
              colour (grayscale only, so text keeps its contrast). */}
          <div
            className={cx(
              "flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pt-5 pb-8 transition-[filter] duration-200 sm:px-6",
              agentOfflineOnly && "grayscale-[65%]",
            )}
          >
            <div className="flex flex-wrap items-center gap-3">
              <SearchField
                className="min-w-[200px] flex-1 sm:max-w-sm"
                placeholder="Search message or event type"
                aria-label="Search logs"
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

            <section className="min-w-0 overflow-x-auto rounded-2xl border border-border-table bg-background-secondary-default">
              {loading ? (
                <div className="flex flex-col gap-3 p-5">
                  <Skeleton className="h-10 w-full rounded-lg" />
                  <Skeleton className="h-10 w-full rounded-lg" />
                  <Skeleton className="h-10 w-full rounded-lg" />
                </div>
              ) : logs.length === 0 ? (
                <p className="py-10 text-center text-body-regular text-text-tertiary">No logs match these filters.</p>
              ) : isPhone ? (
                <ul className="m-0 flex list-none flex-col p-0">
                  {logs.map((l) => (
                    <li key={l.id} className="border-b border-border-table last:border-b-0">
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedLog(l)}
                        onKeyDown={(e) => e.key === "Enter" && setSelectedLog(l)}
                        className="flex cursor-pointer flex-col gap-1.5 px-4 py-3 outline-none hover:bg-background-secondary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Chip variant="bold" color={SEVERITY_CHIP[l.severity] ?? "neutral"}>
                            {severityLabel(l.severity)}
                          </Chip>
                          <span className="text-body-2-regular text-text-tertiary">{formatTimestamp(l.timestamp)}</span>
                        </div>
                        <span className="text-body-medium text-text-primary">{l.event_type}</span>
                        <span className="line-clamp-2 text-body-2-regular text-text-secondary">{l.message}</span>
                        {sourceNameById[l.source_id] && (
                          <span className="text-body-2-regular text-text-tertiary">{sourceNameById[l.source_id]}</span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <Table
                  aria-label="Logs"
                  size="sm"
                  className="tp-quiet-table"
                  onRowAction={(key) => setSelectedLog(logs.find((l) => l.id === key) ?? null)}
                >
                  <TableHeader>
                    <TableColumn id="severity">Severity</TableColumn>
                    <TableColumn id="timestamp">Time</TableColumn>
                    <TableColumn id="event" isRowHeader>
                      Event
                    </TableColumn>
                    <TableColumn id="message">Message</TableColumn>
                  </TableHeader>
                  <TableBody items={logs}>
                    {(l) => (
                      <TableRow id={l.id} className="cursor-pointer hover:bg-background-secondary-hover">
                        <TableCell>
                          <Chip variant="bold" color={SEVERITY_CHIP[l.severity] ?? "neutral"}>
                            {severityLabel(l.severity)}
                          </Chip>
                        </TableCell>
                        <TableCell>
                          <span className="whitespace-nowrap text-text-secondary">{formatTimestamp(l.timestamp)}</span>
                        </TableCell>
                        <TableCell>
                          <span className="block truncate font-medium text-text-primary">{l.event_type}</span>
                          {sourceNameById[l.source_id] && (
                            <span className="block truncate text-text-tertiary">{sourceNameById[l.source_id]}</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <span className="block max-w-[480px] truncate text-text-primary" title={l.message}>
                            {l.message}
                          </span>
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

          <LogDetailModal
            open={!!selectedLog}
            onClose={() => setSelectedLog(null)}
            log={selectedLog}
            onFilterBySource={handleFilterBySource}
            onFilterByWindow={handleFilterByWindow}
            sourceName={selectedLog && sourceNameById[selectedLog.source_id]}
          />
        </div>
      )}
    </SetupLockOverlay>
  );
}
