import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { SetupLockOverlay } from "../components/common/SetupLockOverlay";
import ReportPdfModal from "../components/screens/ReportPdfModal";
import BuilderTab from "../components/reports/BuilderTab";
import ComplianceTab from "../components/reports/ComplianceTab";
import ExportMenu from "../components/reports/ExportMenu";
import LibraryTab from "../components/reports/LibraryTab";
import ReportTab from "../components/reports/ReportTab";
import ScheduleModal from "../components/reports/ScheduleModal";
import { cx } from "@/utils/cx";
import { Button } from "@/components/base/buttons/button";
import { Tab, TabList, Tabs } from "@/components/base/tabs/tabs";

const TABS = [
  { id: "report", label: "Report" },
  { id: "compliance", label: "Compliance" },
  { id: "builder", label: "Builder" },
  { id: "library", label: "Library" },
];

export default function ReportsPage() {
  const [tab, setTab] = useState("report");
  // Which of Daily/Weekly/Monthly is selected inside the "Report" tab; lifted
  // here so the header's subtitle can tell whether the last generated report
  // belongs to the tab being viewed.
  const [reportType, setReportType] = useState("daily");
  const [libraryJump, setLibraryJump] = useState(0);
  const [lastReport, setLastReport] = useState(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [pdfModalReport, setPdfModalReport] = useState(null);
  const { user } = useAuth();

  function handleGenerated(report) {
    setLastReport(report);
    setLibraryJump((n) => n + 1);
  }

  const activeType = tab === "report" ? reportType : tab;
  const showSubtitle = lastReport && lastReport.type === activeType;
  const period =
    lastReport && lastReport.period_start === lastReport.period_end
      ? lastReport.period_start
      : lastReport && `${lastReport.period_start} to ${lastReport.period_end}`;

  return (
    <SetupLockOverlay variant="compact">
      {({ agentOfflineOnly }) => (
        <div className="bui-scope flex min-h-0 flex-1 flex-col overflow-hidden">
          <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-4 pt-6 pb-4 sm:px-6">
            <div className="min-w-0">
              <h1 className="text-title-1-semibold text-text-primary">Reports</h1>
              <p className="mt-1 min-h-5 text-body-regular text-text-secondary">
                {showSubtitle &&
                  `${period} · Generated ${new Date(lastReport.generated_at).toLocaleTimeString()} by ${user?.full_name ?? "—"}`}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" size="small" onClick={() => setScheduleOpen(true)}>
                Schedule delivery
              </Button>
              <ExportMenu report={showSubtitle ? lastReport : null} onViewPdf={() => setPdfModalReport(lastReport)} />
            </div>
          </header>

          <div className="px-4 sm:px-6">
            <Tabs selectedKey={tab} onSelectionChange={(key) => setTab(String(key))}>
              <TabList aria-label="Report sections">
                {TABS.map((t) => (
                  <Tab key={t.id} id={t.id}>
                    {t.label}
                  </Tab>
                ))}
              </TabList>
            </Tabs>
          </div>

          {/* While the agent is offline the data is stale; it loses its colour
              (grayscale only, so text keeps its contrast). */}
          <div
            className={cx(
              "flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pt-4 pb-8 transition-[filter] duration-200 sm:px-6",
              agentOfflineOnly && "grayscale-[65%]",
            )}
          >
            <div key={tab} className="tp-mini-pane-enter">
              {tab === "report" && (
                <ReportTab
                  reportType={reportType}
                  onReportTypeChange={setReportType}
                  onGenerated={handleGenerated}
                  onOpenSchedule={() => setScheduleOpen(true)}
                />
              )}
              {tab === "compliance" && <ComplianceTab onGenerated={handleGenerated} />}
              {tab === "builder" && (
                <BuilderTab onGenerated={handleGenerated} onOpenLibrary={() => setTab("library")} />
              )}
              {tab === "library" && <LibraryTab jumpToken={libraryJump} />}
            </div>
          </div>

          <ScheduleModal open={scheduleOpen} onClose={() => setScheduleOpen(false)} />
          <ReportPdfModal
            open={!!pdfModalReport}
            onClose={() => setPdfModalReport(null)}
            reportId={pdfModalReport?.id}
            filename={pdfModalReport ? `${pdfModalReport.type}_report_${pdfModalReport.id}.pdf` : ""}
          />
        </div>
      )}
    </SetupLockOverlay>
  );
}
