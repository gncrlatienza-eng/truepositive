import { formatDuration } from "../../../utils/format";
import { BigStat, Note, PanelAlertList, PanelStack, Section } from "./PanelPrimitives";

export default function CriticalPanel({ data }) {
  return (
    <PanelStack>
      <BigStat value={data.count} label="critical alerts active" severity="critical" />
      <Note>
        SLA: a critical alert should get a first action — ack, escalate, or resolve — within 15 minutes of firing. Older
        than that counts as breached.
      </Note>
      {data.oldest_title && (
        <Note tone={data.sla_breached ? "bad" : undefined}>
          Oldest: {data.oldest_title}, {formatDuration(data.oldest_age_seconds)} ago
          {data.sla_breached ? " · SLA breached (15 min)" : ""}
        </Note>
      )}
      <Section title="Recent critical alerts">
        <PanelAlertList items={data.recent} emptyMessage="No critical alerts." />
      </Section>
    </PanelStack>
  );
}
