import { useState } from "react";
import { generateReport } from "../../api/reports";
import { useToast } from "../common/Toast";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Select, SelectItem } from "@/components/base/select/select";
import { DateField } from "./DateField";
import { REPORT_TYPE_OPTIONS, today } from "./reportUtils";

// Real fields, not marketing copy: lifted from what report_service.py's
// _daily_data/_weekly_data/_monthly_data/_compliance_rows actually populate,
// so this can't drift into promising a field the backend doesn't compute.
const BUILDER_TYPE_DESCRIPTIONS = {
  daily:
    "Events ingested, alerts created, critical alerts, mean time to triage, an hourly event chart, top event types, and agent coverage — all for a single day.",
  weekly:
    "The same event/alert/critical KPIs as Daily plus mean time to resolve, a day-by-day alert chart, and trending detection rules over a 7-day window.",
  monthly:
    "A written executive summary, event/alert volume trend, and incidents opened vs. resolved over a 30-day window.",
  compliance:
    "Four real controls checked against your org's own data: log retention, incident SLA, high-severity alert count, and enabled detection-rule coverage.",
};

const TYPES = [...REPORT_TYPE_OPTIONS, { key: "compliance", label: "Compliance" }];

export default function BuilderTab({ onGenerated, onOpenLibrary }) {
  const [type, setType] = useState("daily");
  const [useCustomRange, setUseCustomRange] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(false);
  const showToast = useToast();

  async function handleGenerate() {
    if (useCustomRange && (!from || !to)) {
      showToast("Pick both a start and end date for a custom range.", "error");
      return;
    }
    setLoading(true);
    try {
      const generated = await generateReport(
        type,
        undefined,
        useCustomRange ? { periodStart: from, periodEnd: to } : {},
      );
      showToast("Report generated — see it in the Library tab.", "success");
      onGenerated(generated);
    } catch {
      showToast("Could not generate that report.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="flex max-w-xl flex-col gap-4 rounded-2xl border border-border-table bg-background-secondary-default p-5">
      <div className="flex flex-col gap-1.5">
        <Select label="Report type" selectedKey={type} onSelectionChange={(key) => key && setType(String(key))}>
          {TYPES.map((o) => (
            <SelectItem key={o.key} id={o.key}>
              {o.label}
            </SelectItem>
          ))}
        </Select>
        <p className="m-0 text-body-2-regular text-text-secondary">{BUILDER_TYPE_DESCRIPTIONS[type]}</p>
      </div>

      <Checkbox isSelected={useCustomRange} onChange={setUseCustomRange}>
        Use a custom date range instead of the default rolling window
      </Checkbox>

      {useCustomRange && (
        <div className="grid grid-cols-2 gap-3">
          <DateField label="From" value={from} max={today()} onChange={(e) => setFrom(e.target.value)} />
          <DateField label="To" value={to} min={from} max={today()} onChange={(e) => setTo(e.target.value)} />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button disabled={loading} onClick={handleGenerate}>
          {loading ? "Generating…" : "Generate report"}
        </Button>
        <button
          type="button"
          onClick={onOpenLibrary}
          className="cursor-pointer rounded-md border-0 bg-transparent p-0 text-body-medium text-accent-400 outline-none hover:text-accent-300 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
        >
          Open the Library
        </button>
      </div>
    </section>
  );
}
