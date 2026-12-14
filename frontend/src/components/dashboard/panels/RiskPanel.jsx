import { theme } from "../../../styles/theme";
import { severityLabel } from "../../../utils/severity";
import { RadialGauge } from "../../charts/RadialGauge";
import { BigStat, KeyValueList, Note, PanelStack, Section } from "./PanelPrimitives";

// Risk level → the severity whose status colour it borrows.
const LEVEL_SEVERITY = { High: "critical", Elevated: "high", Moderate: "medium", Low: "ok" };

// Same bands the text line below states — 40+ is "High" with no ceiling, so
// the gauge's scale caps at 60 (needle pins there for anything past it).
const RISK_BANDS = [
  { max: 8, color: theme.color.severity.ok, label: "Low" },
  { max: 20, color: theme.color.severity.medium, label: "Moderate" },
  { max: 40, color: theme.color.severity.high, label: "Elevated" },
  { max: 60, color: theme.color.severity.critical, label: "High" },
];

export default function RiskPanel({ data }) {
  return (
    <PanelStack>
      <div className="flex items-center gap-4">
        <RadialGauge value={data.score} bands={RISK_BANDS} size={110} thickness={12} />
        <BigStat value={data.score} label={data.level} severity={LEVEL_SEVERITY[data.level]} />
      </div>
      <Note>
        Weighted score: Critical ×4, High ×2, Medium ×1, OK ×0.3, over currently active (not resolved) alerts. Bands:
        0–8 Low, 8–20 Moderate, 20–40 Elevated, 40+ High.
      </Note>
      <Section title="Breakdown">
        <KeyValueList
          rows={data.breakdown.map((row) => ({
            key: row.severity,
            label: severityLabel(row.severity),
            value: `${row.count} × ${row.weight} = ${row.contribution}`,
          }))}
        />
      </Section>
      {data.top_rule && (
        <Section title="Top contributing rule">
          <KeyValueList rows={[{ key: "rule", label: data.top_rule.label, value: `${data.top_rule.count} alerts` }]} />
        </Section>
      )}
    </PanelStack>
  );
}
