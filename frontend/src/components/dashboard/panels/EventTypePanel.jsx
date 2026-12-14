import { BigStat, PanelStack, Section, SeverityCounts } from "./PanelPrimitives";

// "Type" panel — keyed off Log.event_type (from the Events panel's "by
// type" rows). The schema has no per-alert Windows-event-ID concept the
// way the mockup's mock data does, so this reads real log/alert counts by
// exact event_type match instead.
export default function EventTypePanel({ data }) {
  return (
    <PanelStack>
      <BigStat value={data.log_count} label={`log events · ${data.alert_count} produced alerts`} />
      <Section title="By severity">
        <SeverityCounts items={data.by_severity} />
      </Section>
    </PanelStack>
  );
}
