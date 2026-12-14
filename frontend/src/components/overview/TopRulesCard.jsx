import { RowBar } from "../dashboard/panels/PanelPrimitives";
import { OverviewCard } from "./OverviewCard";

// Which detection rules fire most: each rule's share of alerts as a neutral
// bar (cyan is kept for actions, not data), each row a button that opens
// the rule's drill-down.
export function TopRulesCard({ rows, onSelect, note }) {
  return (
    <OverviewCard title="Top alert types" note={note} className="h-full">
      {rows.length === 0 ? (
        <p className="px-5 pt-2 pb-6 text-body-regular text-text-tertiary">No alerts in this window.</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-1 px-3 pt-1 pb-4">
          {rows.map((r) => (
            <li key={r.rule_id ?? r.label}>
              <button
                type="button"
                disabled={!r.rule_id}
                onClick={() => onSelect(r.rule_id)}
                aria-label={`${r.label}: ${r.count} alerts, ${r.pct}%. Open rule details`}
                className="w-full cursor-pointer rounded-xl border-0 bg-transparent px-2 py-2.5 text-start outline-none transition-colors duration-150 ease-out hover:bg-background-secondary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring disabled:cursor-default"
              >
                <RowBar label={r.label} count={r.count} pct={r.pct} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </OverviewCard>
  );
}
