import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { generateReport, listSchedules } from "../../api/reports";
import { useToast } from "../common/Toast";
import { OverviewCard } from "../overview/OverviewCard";
import { Button } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import { Select, SelectItem } from "@/components/base/select/select";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control/segmented-control";
import { Skeleton } from "@/components/base/skeleton/skeleton";
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from "@/components/base/table/table";
import AgentsModal from "./AgentsModal";
import { DateField } from "./DateField";
import {
  COMPARE_LABEL,
  REPORT_TYPE_OPTIONS,
  REPORT_TYPE_STEP_DAYS,
  TREND_ARROW,
  shiftDate,
  today,
} from "./reportUtils";

function trendChip(trendGood) {
  if (trendGood == null) return "neutral";
  return trendGood ? "lime" : "rose";
}

// The period comparison: tabular, right-aligned, with colour only on the
// change column. Each KPI carries its own delta_pct/previous_value exactly as
// report_service computes them (against the immediately preceding
// equal-length period). Comparing against an arbitrary second period would
// need backend support, so it is deliberately not attempted here.
function ComparisonTable({ kpis, compareTo, type }) {
  const showComparison = compareTo !== "none";
  return (
    <OverviewCard
      title="Period comparison"
      note={showComparison ? `vs. ${COMPARE_LABEL[type].toLowerCase()}` : undefined}
    >
      <Table aria-label="Period comparison" className="tp-quiet-table">
        <TableHeader>
          <TableColumn id="metric" isRowHeader>
            Metric
          </TableColumn>
          <TableColumn id="value">
            <span className="block text-right">This period</span>
          </TableColumn>
          {showComparison && (
            <TableColumn id="previous">
              <span className="block text-right">Previous</span>
            </TableColumn>
          )}
          {showComparison && (
            <TableColumn id="change">
              <span className="block text-right">Change</span>
            </TableColumn>
          )}
        </TableHeader>
        <TableBody items={kpis.map((k) => ({ ...k, id: k.label }))}>
          {(k) => (
            <TableRow id={k.id}>
              <TableCell>
                <span className="text-body-regular text-text-primary">{k.label}</span>
              </TableCell>
              <TableCell>
                <span className="block text-right font-medium tabular-nums text-text-primary">{k.value}</span>
              </TableCell>
              {showComparison && (
                <TableCell>
                  <span className="block text-right tabular-nums text-text-secondary">{k.previous_value ?? "—"}</span>
                </TableCell>
              )}
              {showComparison && (
                <TableCell>
                  <span className="flex justify-end">
                    {k.delta_pct != null ? (
                      <Chip variant="bold" color={trendChip(k.trend_good)}>
                        {TREND_ARROW[k.trend]} {Math.abs(k.delta_pct)}%
                      </Chip>
                    ) : (
                      <span className="text-text-tertiary">—</span>
                    )}
                  </span>
                </TableCell>
              )}
            </TableRow>
          )}
        </TableBody>
      </Table>
    </OverviewCard>
  );
}

// A text-style action inside the facts line.
function FactButton({ onPress, children }) {
  return (
    <button
      type="button"
      onClick={onPress}
      className="inline-flex min-h-6 items-center max-sm:min-h-8 cursor-pointer rounded-md border-0 bg-transparent p-0 text-body-2-medium text-accent-400 outline-none hover:text-accent-300 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
    >
      {children}
    </button>
  );
}

// Daily / Weekly / Monthly share one shape: a toolbar, one line of facts, and
// the comparison table. Only the metrics (report.data) change per type.
export default function ReportTab({ reportType, onReportTypeChange, onGenerated, onOpenSchedule }) {
  const [refDate, setRefDate] = useState(today());
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [compareTo, setCompareTo] = useState("previous");
  const [schedules, setSchedules] = useState([]);
  const [agentsOpen, setAgentsOpen] = useState(false);
  const showToast = useToast();

  async function handleGenerate(type, dateOverride) {
    setLoading(true);
    try {
      const generated = await generateReport(type, dateOverride !== undefined ? dateOverride : refDate);
      setReport(generated);
      onGenerated(generated);
    } catch {
      showToast(`Could not generate the ${type} report.`, "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    handleGenerate(reportType, today());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportType]);

  useEffect(() => {
    listSchedules()
      .then(setSchedules)
      .catch(() => {});
  }, []);

  function stepDate(deltaDays) {
    const next = shiftDate(refDate, deltaDays);
    setRefDate(next);
    handleGenerate(reportType, next);
  }

  function jumpToday() {
    const t = today();
    setRefDate(t);
    handleGenerate(reportType, t);
  }

  const d = report?.data;
  const activeSchedule = schedules.find((s) => s.report_type === reportType && s.enabled);
  const stepDays = REPORT_TYPE_STEP_DAYS[reportType];
  const connected = d ? d.agents.filter((a) => a.status === "connected").length : 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <SegmentedControl
          aria-label="Report type"
          selectedKeys={[reportType]}
          onSelectionChange={(keys) => {
            const next = [...keys][0];
            if (next) onReportTypeChange(String(next));
          }}
        >
          {REPORT_TYPE_OPTIONS.map((o) => (
            <SegmentedControlItem key={o.key} id={o.key}>
              {o.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>

        <div className="flex items-end gap-1.5">
          <Button
            variant="secondary"
            size="small"
            iconOnly
            leadingIcon={ChevronLeft}
            aria-label="Previous period"
            className="mb-0.5"
            onClick={() => stepDate(-stepDays)}
          />
          <DateField
            label="Period"
            className="w-40"
            value={refDate}
            max={today()}
            onChange={(e) => {
              if (!e.target.value) return;
              setRefDate(e.target.value);
              handleGenerate(reportType, e.target.value);
            }}
          />
          <Button
            variant="secondary"
            size="small"
            iconOnly
            leadingIcon={ChevronRight}
            aria-label="Next period"
            className="mb-0.5"
            disabled={refDate >= today()}
            onClick={() => stepDate(stepDays)}
          />
        </div>

        <Select
          label="Compare to"
          className="w-48"
          selectedKey={compareTo}
          onSelectionChange={(key) => key && setCompareTo(String(key))}
        >
          <SelectItem id="previous">{COMPARE_LABEL[reportType]}</SelectItem>
          <SelectItem id="none">None</SelectItem>
        </Select>

        <Button
          variant="secondary"
          size="small"
          className="mb-0.5 sm:ml-auto"
          disabled={loading}
          onClick={() => handleGenerate(reportType)}
        >
          {loading ? "Generating…" : "Regenerate"}
        </Button>
      </div>

      {loading && !d && (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-5 w-72 rounded-lg" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      )}

      {d && (
        <div
          key={`${reportType}-${refDate}`}
          className={`tp-mini-pane-enter flex flex-col gap-4 transition-opacity duration-150 ${loading ? "opacity-50" : ""}`}
        >
          {/* One line of facts in place of four status tiles; each of the
              period, generated time and schedule appears once on this page. */}
          <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-body-2-regular text-text-secondary">
            {d.agents.length > 0 ? (
              <FactButton onPress={() => setAgentsOpen(true)}>
                {connected} of {d.agents.length} agents reporting
              </FactButton>
            ) : (
              <span>No agents yet</span>
            )}
            <span aria-hidden="true">·</span>
            <FactButton onPress={onOpenSchedule}>
              {activeSchedule ? `Delivers to ${activeSchedule.email}` : "Not scheduled"}
            </FactButton>
            {report.period_end !== today() && (
              <>
                <span aria-hidden="true">·</span>
                <FactButton onPress={jumpToday}>Jump to today</FactButton>
              </>
            )}
          </p>
          <ComparisonTable kpis={d.kpis} compareTo={compareTo} type={reportType} />
          <AgentsModal open={agentsOpen} onClose={() => setAgentsOpen(false)} agents={d.agents} />
        </div>
      )}
    </div>
  );
}
