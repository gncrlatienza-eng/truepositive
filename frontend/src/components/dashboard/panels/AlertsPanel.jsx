import { Chip } from "@/components/base/badges/chip";
import { STATUS_CHIP } from "../../overview/OverviewCard";
import { BigStat, PanelAlertList, PanelStack, Section, SeverityCounts } from "./PanelPrimitives";

export default function AlertsPanel({ data }) {
  return (
    <PanelStack>
      <BigStat value={data.total} label="active alerts" />
      <Section title="By status">
        <div className="flex flex-wrap gap-2">
          {Object.entries(data.by_status).map(([status, count]) => (
            <Chip key={status} variant="bold" color={STATUS_CHIP[status] ?? "neutral"}>
              {status} {count}
            </Chip>
          ))}
        </div>
      </Section>
      <Section title="By severity">
        <SeverityCounts items={data.by_severity} />
      </Section>
      <Section title="Recent">
        <PanelAlertList items={data.recent} />
      </Section>
    </PanelStack>
  );
}
