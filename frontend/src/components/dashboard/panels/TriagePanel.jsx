import { formatDuration } from "../../../utils/format";
import { BigStat, KeyValueList, Note, PanelStack, Section } from "./PanelPrimitives";

export default function TriagePanel({ data }) {
  return (
    <PanelStack>
      <Note>
        Triage time: how long it takes from an alert firing to your first action on it (ack, escalate, or resolve).
        Lower is better: it means alerts aren&apos;t sitting untouched.
      </Note>
      {data.median_seconds != null ? (
        <BigStat
          value={formatDuration(data.median_seconds)}
          label={`median across ${data.sample_size} triaged alerts`}
        />
      ) : (
        <Note>No triaged alerts yet: nothing has moved off &quot;open&quot; status.</Note>
      )}
      {data.slowest_by_rule.length > 0 && (
        <Section title="Slowest by rule">
          <KeyValueList
            rows={data.slowest_by_rule.map((r) => ({
              key: r.rule_id,
              label: r.label,
              value: formatDuration(r.count),
            }))}
          />
        </Section>
      )}
    </PanelStack>
  );
}
