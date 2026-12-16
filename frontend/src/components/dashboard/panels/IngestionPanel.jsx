import { formatLocalHour } from "../../../utils/time";
import { HourlyChart, KeyValueList, PanelStack, Section, Stat, StatGrid } from "./PanelPrimitives";

export default function IngestionPanel({ data }) {
  return (
    <PanelStack>
      <Section title="Last 24h">
        <HourlyChart points={data.hourly} />
      </Section>
      <StatGrid>
        <Stat
          label="Peak hour"
          value={formatLocalHour(data.peak_hour_start) ?? data.peak_hour_label ?? "—"}
          sub={`${data.peak_count} events`}
        />
        <Stat label="Average per hour" value={data.avg_per_hour} />
        <Stat label="Today total" value={data.today_total} />
        <Stat
          label="vs previous period"
          value={data.delta_vs_previous_pct != null ? `${data.delta_vs_previous_pct}%` : "—"}
        />
      </StatGrid>
      {(data.top_type || data.top_source) && (
        <Section title="Top contributors">
          <KeyValueList
            rows={[
              data.top_type && {
                key: "type",
                label: `Type: ${data.top_type.label}`,
                value: `${data.top_type.count} · ${data.top_type.pct}%`,
              },
              data.top_source && {
                key: "source",
                label: `Source: ${data.top_source.name}`,
                value: data.top_source.count,
              },
            ].filter(Boolean)}
          />
        </Section>
      )}
    </PanelStack>
  );
}
