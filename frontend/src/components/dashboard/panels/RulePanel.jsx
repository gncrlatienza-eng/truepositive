import { Chip } from "@/components/base/badges/chip";
import { severityLabel } from "../../../utils/severity";
import { SEVERITY_CHIP } from "../../overview/OverviewCard";
import {
  EmptyNote,
  HourlyChart,
  KeyValueList,
  PanelAlertList,
  PanelStack,
  Section,
  Stat,
  StatGrid,
} from "./PanelPrimitives";

// "Pattern" panel — keyed off AlertRule (from the dashboard's Top Alert
// Types clicks). No MITRE tactic/TID, risk-label chip, or exception
// workflow — that heuristic/narrative layer is explicitly out of scope
// this sprint (see docs/SPRINT_PLAN.md Sprint 4).
export default function RulePanel({ data }) {
  return (
    <PanelStack>
      <div className="flex flex-wrap items-center gap-2">
        <Chip variant="bold" color={SEVERITY_CHIP[data.severity] ?? "neutral"}>
          {severityLabel(data.severity)}
        </Chip>
        <Chip variant="bold" color={data.enabled ? "lime" : "neutral"}>
          {data.enabled ? "Enabled" : "Disabled"}
        </Chip>
      </div>
      <StatGrid>
        <Stat
          label="Today"
          value={data.count_today}
          sub={data.vs_yesterday_pct != null ? `${data.vs_yesterday_pct}% vs yesterday` : undefined}
        />
        <Stat label="Yesterday" value={data.count_yesterday} />
        <Stat
          label="Weekly average per day"
          value={data.weekly_avg}
          sub={data.vs_weekly_pct != null ? `${data.vs_weekly_pct}% vs weekly` : undefined}
        />
        <Stat label="Monthly average per day" value={data.monthly_avg} />
      </StatGrid>
      <Section title="Last 24h">
        <HourlyChart points={data.hourly} />
      </Section>
      <Section title="Top sources">
        {data.top_sources.length === 0 ? (
          <EmptyNote>None.</EmptyNote>
        ) : (
          <KeyValueList rows={data.top_sources.map((s) => ({ key: s.source_id, label: s.name, value: s.count }))} />
        )}
      </Section>
      <Section title="Recent alerts">
        <PanelAlertList items={data.recent} />
      </Section>
      <Section title="Other active rules">
        {data.other_rules.length === 0 ? (
          <EmptyNote>None.</EmptyNote>
        ) : (
          <KeyValueList rows={data.other_rules.map((r) => ({ key: r.rule_id, label: r.label, value: r.count }))} />
        )}
      </Section>
    </PanelStack>
  );
}
