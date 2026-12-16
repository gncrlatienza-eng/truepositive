import { useEffect, useState } from "react";
import { generateReport } from "../../api/reports";
import { useToast } from "../common/Toast";
import { InfoTooltip } from "../common/InfoTooltip";
import { Section } from "../common/DrawerParts";
import { Button } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import { Skeleton } from "@/components/base/skeleton/skeleton";
import { CONTROL_CHIP, CONTROL_LABEL } from "./reportUtils";

const COMPLIANCE_CONTROL_HELP = {
  "Log retention":
    "Real count of logs ingested in the last 90 days, checked against a fixed floor — a proxy for whether logging is genuinely active, not a retention-policy audit.",
  "Incident SLA": "Share of resolved incidents that were closed within their own configured SLA window.",
  "Access anomalies":
    "Count of Critical/High severity alerts raised this period — any is flagged for review, since these are exactly the alerts worth a second look.",
  "Rule coverage":
    "Number of currently enabled detection rules — a floor on baseline monitoring coverage, not a claim those rules are sufficient.",
};

function ControlRow({ row }) {
  return (
    <li className="flex flex-col gap-1 rounded-2xl border border-border-table bg-background-secondary-default p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-body-medium text-text-primary">{row.framework}</span>
        <Chip variant="bold" color={CONTROL_CHIP[row.status] ?? "neutral"}>
          {CONTROL_LABEL[row.status] ?? row.status}
        </Chip>
      </div>
      <span className="flex items-center gap-1 text-body-regular text-text-primary">
        {row.control}
        {COMPLIANCE_CONTROL_HELP[row.control] && <InfoTooltip text={COMPLIANCE_CONTROL_HELP[row.control]} />}
      </span>
      <span className="text-body-2-regular text-text-secondary">
        {row.metric_label}: {row.value} (threshold {row.threshold})
      </span>
    </li>
  );
}

export default function ComplianceTab({ onGenerated }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const showToast = useToast();

  async function handleGenerate() {
    setLoading(true);
    try {
      const generated = await generateReport("compliance", undefined);
      setReport(generated);
      onGenerated(generated);
    } catch {
      showToast("Could not generate the compliance report.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    handleGenerate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rows = report?.data?.framework_rows ?? [];
  const passCount = rows.filter((r) => r.status === "pass").length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="m-0 text-headline-medium text-text-primary">
            {rows.length > 0 ? `${passCount} of ${rows.length} controls passing` : "Compliance evidence"}
          </h2>
          {report && (
            <p className="m-0 mt-0.5 text-body-2-regular text-text-secondary">
              Evidence pulled {new Date(report.generated_at).toLocaleString()}
            </p>
          )}
        </div>
        <Button variant="secondary" size="small" disabled={loading} onClick={handleGenerate}>
          {loading ? "Generating…" : "Regenerate"}
        </Button>
      </div>

      {loading && rows.length === 0 && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
      )}

      {rows.length > 0 && (
        <ul
          className={`m-0 grid list-none grid-cols-1 gap-3 p-0 transition-opacity duration-150 lg:grid-cols-2 ${loading ? "opacity-50" : ""}`}
        >
          {rows.map((row, i) => (
            <ControlRow key={i} row={row} />
          ))}
        </ul>
      )}

      {rows.length > 0 && (
        <Section title="What does Pass / Review mean?">
          <p className="m-0 text-body-regular text-text-secondary">
            Each control checks a real count from your org&apos;s own data against a fixed, documented threshold — these
            are conservative sanity checks, not a formal SOC2/HIPAA/PCI-DSS certification. &ldquo;Review&rdquo; means
            the current count fell short of the threshold and is worth a human look; &ldquo;N/A&rdquo; means there
            isn&apos;t enough data yet (e.g. no resolved incidents) to compute the metric.
          </p>
        </Section>
      )}
    </div>
  );
}
