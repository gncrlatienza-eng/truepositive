import { BigStat, EmptyNote, KeyValueList, PanelAlertList, PanelStack, Section } from "./PanelPrimitives";

export default function SeverityPanel({ data }) {
  return (
    <PanelStack>
      <BigStat value={data.count} label={`${data.pct_of_active}% of active alerts`} severity={data.severity} />
      <Section title="By rule">
        {data.by_rule.length === 0 ? (
          <EmptyNote />
        ) : (
          <KeyValueList rows={data.by_rule.map((r) => ({ key: r.rule_id, label: r.label, value: r.count }))} />
        )}
      </Section>
      <Section title="By source">
        {data.by_source.length === 0 ? (
          <EmptyNote />
        ) : (
          <KeyValueList rows={data.by_source.map((s) => ({ key: s.source_id, label: s.name, value: s.count }))} />
        )}
      </Section>
      <Section title="Recent">
        <PanelAlertList items={data.recent} />
      </Section>
    </PanelStack>
  );
}
