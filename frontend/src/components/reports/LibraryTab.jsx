import { useEffect, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { exportReportCsv, listReports } from "../../api/reports";
import { useToast } from "../common/Toast";
import { useIsPhone } from "../../hooks/useIsPhone";
import ReportViewModal from "../screens/ReportViewModal";
import ReportPdfModal from "../screens/ReportPdfModal";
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
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from "@/components/base/table/table";
import { TYPE_CHIP, downloadBlob, summarizeReport } from "./reportUtils";

const LIBRARY_PAGE_SIZE = 10;

function TypeChip({ type }) {
  return (
    <Chip variant="bold" color={TYPE_CHIP[type] ?? "neutral"}>
      {type.charAt(0).toUpperCase() + type.slice(1)}
    </Chip>
  );
}

const period = (r) => `${r.period_start} to ${r.period_end}`;

export default function LibraryTab({ jumpToken }) {
  const [reports, setReports] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [viewing, setViewing] = useState(null);
  const [pdfViewing, setPdfViewing] = useState(null);
  const isPhone = useIsPhone();
  const showToast = useToast();

  function refresh(atPage) {
    setLoading(true);
    listReports({ limit: LIBRARY_PAGE_SIZE, offset: atPage * LIBRARY_PAGE_SIZE })
      .then((r) => {
        setReports(r.items);
        setTotal(r.total);
      })
      .finally(() => setLoading(false));
  }

  // A new report was just generated elsewhere on the page: jump back to
  // page 0 so it's visible.
  useEffect(() => {
    setPage(0);
  }, [jumpToken]);

  useEffect(() => {
    refresh(page);
  }, [page, jumpToken]);

  async function handleExportCsv(reportId, type) {
    try {
      const blob = await exportReportCsv(reportId);
      downloadBlob(blob, `${type}_report_${reportId}.csv`);
    } catch {
      showToast("Could not export that report as CSV.", "error");
    }
  }

  const pageCount = Math.max(1, Math.ceil(total / LIBRARY_PAGE_SIZE));

  return (
    <div className="flex flex-col gap-4">
      <p className="m-0 text-body-regular text-text-secondary">All generated reports, newest first.</p>

      <section className="min-w-0 rounded-2xl border border-border-table bg-background-secondary-default">
        {loading && reports.length === 0 ? (
          <div className="flex flex-col gap-3 p-5">
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        ) : reports.length === 0 ? (
          <p className="py-10 text-center text-body-regular text-text-tertiary">
            No reports yet. Use the Builder tab to create one.
          </p>
        ) : isPhone ? (
          <ul className="m-0 flex list-none flex-col p-0">
            {reports.map((r) => (
              <li key={r.id} className="flex flex-col gap-2 border-b border-border-table px-4 py-3 last:border-b-0">
                <div className="flex items-center justify-between gap-2">
                  <TypeChip type={r.type} />
                  <span className="text-body-2-regular text-text-tertiary">
                    {new Date(r.generated_at).toLocaleString()}
                  </span>
                </div>
                <span className="text-body-medium text-text-primary">{period(r)}</span>
                <span className="text-body-2-regular text-text-secondary">{summarizeReport(r)}</span>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" size="small" onClick={() => setViewing(r)}>
                    View
                  </Button>
                  <Button variant="secondary" size="small" onClick={() => handleExportCsv(r.id, r.type)}>
                    CSV
                  </Button>
                  <Button variant="secondary" size="small" onClick={() => setPdfViewing(r)}>
                    PDF
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Table aria-label="Report library" size="sm" className="tp-quiet-table">
            <TableHeader>
              <TableColumn id="type">Type</TableColumn>
              <TableColumn id="period" isRowHeader>
                Period
              </TableColumn>
              <TableColumn id="owner">Owner</TableColumn>
              <TableColumn id="generated">Generated</TableColumn>
              <TableColumn id="actions">
                <span className="sr-only">Actions</span>
              </TableColumn>
            </TableHeader>
            <TableBody items={reports}>
              {(r) => (
                <TableRow id={r.id}>
                  <TableCell>
                    <TypeChip type={r.type} />
                  </TableCell>
                  <TableCell>
                    <span className="block font-medium text-text-primary">{period(r)}</span>
                    <span className="block truncate text-text-tertiary">{summarizeReport(r)}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-text-secondary">{r.owner_email || "—"}</span>
                  </TableCell>
                  <TableCell>
                    <span className="whitespace-nowrap text-text-secondary">
                      {new Date(r.generated_at).toLocaleString()}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="flex items-center justify-end gap-1.5">
                      <Button variant="secondary" size="small" onClick={() => setViewing(r)}>
                        View
                      </Button>
                      <Dropdown>
                        <DropdownTrigger
                          aria-label="More actions"
                          className="inline-flex size-8 items-center justify-center rounded-lg border border-border-button-default bg-transparent text-text-primary hover:bg-background-secondary-hover"
                        >
                          <MoreHorizontal size={16} strokeWidth={1.6} aria-hidden="true" />
                        </DropdownTrigger>
                        <DropdownPopover
                          aria-label="Download"
                          placement="bottom end"
                          variant="compact"
                          className="bui-scope w-[140px]"
                        >
                          <DropdownGroup>
                            <DropdownItem onSelect={() => handleExportCsv(r.id, r.type)} className="text-text-primary">
                              Download CSV
                            </DropdownItem>
                            <DropdownItem onSelect={() => setPdfViewing(r)} className="text-text-primary">
                              Open PDF
                            </DropdownItem>
                          </DropdownGroup>
                        </DropdownPopover>
                      </Dropdown>
                    </span>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
        {pageCount > 1 && (
          <footer className="flex items-center justify-between gap-3 border-t border-border-table px-4 py-3">
            <span className="text-body-2-regular text-text-tertiary">
              Page {page + 1} of {pageCount}
            </span>
            <span className="flex gap-2">
              <Button variant="secondary" size="small" disabled={page === 0} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <Button
                variant="secondary"
                size="small"
                disabled={page + 1 >= pageCount}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </span>
          </footer>
        )}
      </section>

      <ReportViewModal open={!!viewing} onClose={() => setViewing(null)} report={viewing} />
      <ReportPdfModal
        open={!!pdfViewing}
        onClose={() => setPdfViewing(null)}
        reportId={pdfViewing?.id}
        filename={pdfViewing ? `${pdfViewing.type}_report_${pdfViewing.id}.pdf` : ""}
      />
    </div>
  );
}
