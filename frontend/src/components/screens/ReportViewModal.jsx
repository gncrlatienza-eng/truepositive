import Modal from "../common/Modal";
import { Chip } from "@/components/base/badges/chip";
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from "@/components/base/table/table";
import { CONTROL_CHIP, CONTROL_LABEL, TREND_ARROW } from "../reports/reportUtils";

function trendChip(trendGood) {
  if (trendGood == null) return "neutral";
  return trendGood ? "lime" : "rose";
}

function KpiRow({ kpis }) {
  return (
    <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {kpis.map((k) => (
        <div key={k.label} className="rounded-xl border border-border-table bg-background-primary-default p-3">
          <div className="text-body-2-regular text-text-tertiary">{k.label}</div>
          <div className="mt-1 flex flex-wrap items-baseline gap-2">
            <span className="text-title-3-medium text-text-primary">{k.value ?? "—"}</span>
            {k.delta_pct != null && (
              <Chip variant="bold" color={trendChip(k.trend_good)}>
                {TREND_ARROW[k.trend]} {Math.abs(k.delta_pct)}%
              </Chip>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function SimpleBars({ items, labelKey, valueKey }) {
  const max = Math.max(1, ...items.map((i) => i[valueKey]));
  return (
    <div className="mb-5 flex h-24 items-end gap-1" role="img" aria-label="Bar chart">
      {items.map((item) => (
        <div
          key={item[labelKey]}
          title={`${item[labelKey]}: ${item[valueKey]}`}
          className="flex h-full flex-1 items-end"
        >
          <div
            className="w-full rounded-t-sm bg-accent-400 opacity-75"
            style={{ height: `${Math.round((item[valueKey] / max) * 100)}%` }}
          />
        </div>
      ))}
    </div>
  );
}

function Heading({ children }) {
  return <h4 className="m-0 mb-2 text-body-medium text-text-secondary">{children}</h4>;
}

function CountList({ rows, suffix = "" }) {
  return (
    <ul className="m-0 mb-5 flex list-none flex-col p-0">
      {rows.map((r) => (
        <li key={r.name} className="flex justify-between gap-3 border-b border-border-table py-1.5 text-body-regular">
          <span className="text-text-primary">{r.name}</span>
          <span className="tabular-nums text-text-secondary">
            {r.count}
            {suffix}
          </span>
        </li>
      ))}
    </ul>
  );
}

// A generated report, read-only: the same data the Report tab and the PDF
// show, in the layout that fits each report type.
export default function ReportViewModal({ open, onClose, report }) {
  if (!report) return null;

  const title = `${report.type.charAt(0).toUpperCase()}${report.type.slice(1)} report: ${report.period_start} to ${report.period_end}`;
  const d = report.data ?? {};

  return (
    <Modal open={open} onClose={onClose} title={title} width={760}>
      {report.type === "compliance" ? (
        <div className="overflow-x-auto rounded-xl border border-border-table">
          <Table aria-label="Compliance controls" size="sm" className="tp-quiet-table">
            <TableHeader>
              <TableColumn id="framework" isRowHeader>
                Framework
              </TableColumn>
              <TableColumn id="control">Control</TableColumn>
              <TableColumn id="value">Value</TableColumn>
              <TableColumn id="status">Status</TableColumn>
            </TableHeader>
            <TableBody items={(d.framework_rows ?? []).map((r, i) => ({ ...r, id: i }))}>
              {(row) => (
                <TableRow id={row.id}>
                  <TableCell>
                    <span className="text-text-primary">{row.framework}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-text-primary">{row.control}</span>
                  </TableCell>
                  <TableCell>
                    <span className="tabular-nums text-text-secondary">{row.value}</span>
                  </TableCell>
                  <TableCell>
                    <Chip variant="bold" color={CONTROL_CHIP[row.status] ?? "neutral"}>
                      {CONTROL_LABEL[row.status] ?? row.status}
                    </Chip>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      ) : report.type === "monthly" ? (
        <>
          <p className="m-0 mb-5 text-body-regular leading-relaxed text-text-secondary">{d.executive_summary}</p>
          {d.kpis && <KpiRow kpis={d.kpis} />}
        </>
      ) : (
        <>
          {d.kpis && <KpiRow kpis={d.kpis} />}
          {d.hour_bars?.length > 0 && (
            <>
              <Heading>Events by hour (today)</Heading>
              <SimpleBars items={d.hour_bars} labelKey="hour" valueKey="today_count" />
            </>
          )}
          {d.alerts_by_day?.length > 0 && (
            <>
              <Heading>Alerts by day</Heading>
              <SimpleBars items={d.alerts_by_day} labelKey="date" valueKey="count" />
            </>
          )}
          {d.top_event_types?.length > 0 && (
            <>
              <Heading>Top event types</Heading>
              <CountList rows={d.top_event_types} />
            </>
          )}
          {d.trending_rules?.length > 0 && (
            <>
              <Heading>Trending rules</Heading>
              <CountList rows={d.trending_rules} suffix="×" />
            </>
          )}
        </>
      )}
    </Modal>
  );
}
