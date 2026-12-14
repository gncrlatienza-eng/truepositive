import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control/segmented-control";

const WINDOWS = [
  { key: "24h", label: "24h" },
  { key: "7d", label: "7d" },
  { key: "30d", label: "30d" },
];

// 24h / 7d / 30d as BoardUI's segmented control (React Aria toggle group:
// arrow keys move, Enter/Space select, the selection is announced).
export function TimeWindowControl({ value, onChange }) {
  return (
    <SegmentedControl
      aria-label="Time window"
      selectedKeys={[value]}
      onSelectionChange={(keys) => {
        const next = [...keys][0];
        if (next) onChange(next);
      }}
    >
      {WINDOWS.map((w) => (
        <SegmentedControlItem key={w.key} id={w.key}>
          {w.label}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}
