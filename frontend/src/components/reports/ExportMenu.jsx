import { ChevronDown } from "lucide-react";
import { exportReportCsv } from "../../api/reports";
import { useToast } from "../common/Toast";
import {
  Dropdown,
  DropdownGroup,
  DropdownItem,
  DropdownPopover,
  DropdownTrigger,
} from "@/components/base/dropdown/dropdown";
import { downloadBlob } from "./reportUtils";

export const MENU_TRIGGER_CLASS =
  "inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-button-default bg-transparent px-3 text-body-medium text-text-primary hover:bg-background-secondary-hover";

// Real export in all three formats; no backend change needed for JSON: the
// full report (including `data`) is already in memory once generated, so a
// client-only Blob download is genuine.
export default function ExportMenu({ report, onViewPdf }) {
  const showToast = useToast();

  async function doExport(format) {
    if (!report) {
      showToast("Generate a report first.", "error");
      return;
    }
    if (format === "pdf") {
      onViewPdf();
      return;
    }
    try {
      if (format === "json") {
        const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
        downloadBlob(blob, `${report.type}_report_${report.id}.json`);
        return;
      }
      const blob = await exportReportCsv(report.id);
      downloadBlob(blob, `${report.type}_report_${report.id}.${format}`);
    } catch {
      showToast(`Could not export that report as ${format.toUpperCase()}.`, "error");
    }
  }

  return (
    <Dropdown>
      <DropdownTrigger className={MENU_TRIGGER_CLASS}>
        Export
        <ChevronDown size={14} strokeWidth={1.6} aria-hidden="true" />
      </DropdownTrigger>
      <DropdownPopover
        aria-label="Export format"
        placement="bottom end"
        variant="compact"
        className="bui-scope w-[140px]"
      >
        <DropdownGroup>
          {["pdf", "csv", "json"].map((f) => (
            <DropdownItem key={f} onSelect={() => doExport(f)} className="text-text-primary">
              {f.toUpperCase()}
            </DropdownItem>
          ))}
        </DropdownGroup>
      </DropdownPopover>
    </Dropdown>
  );
}
