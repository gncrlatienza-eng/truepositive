import { ArrowLeft, MoreHorizontal } from "lucide-react";
import { OverviewCard, SEVERITY_CHIP } from "../overview/OverviewCard";
import { STATUS_CHIP, STATUS_LABEL, riskBand } from "../incidents/incidentMeta";
import { severityLabel } from "../../utils/severity";
import { Button } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import {
  Dropdown,
  DropdownGroup,
  DropdownItem,
  DropdownPopover,
  DropdownTrigger,
} from "@/components/base/dropdown/dropdown";
import { formatCategory } from "./intelUtils";

function Fact({ label, children }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-body-2-regular text-text-tertiary">{label}</dt>
      <dd className="m-0 text-body-regular text-text-primary">{children}</dd>
    </div>
  );
}

function RelatedList({ title, count, empty, children }) {
  return (
    <OverviewCard title={title} note={String(count)}>
      {count === 0 ? <p className="m-0 px-5 pb-5 text-body-regular text-text-secondary">{empty}</p> : children}
    </OverviewCard>
  );
}

// The result of one lookup: what the feed knows, what this org has seen, and
// what to do about it. Block / Allow are the decisions; the rest are one
// menu away.
export default function IndicatorResult({ result, onBack, onAction, onExport }) {
  const band = result.score != null ? riskBand(result.score) : null;
  const status = result.whitelist_status;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Button variant="secondary" size="small" leadingIcon={ArrowLeft} onClick={onBack}>
            Overview
          </Button>
          <h2 className="m-0 mt-3 break-all font-mono text-headline-medium text-text-primary">{result.value}</h2>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {band ? (
              <Chip variant="bold" color={band.chip}>
                Risk {result.score} · {band.label}
              </Chip>
            ) : (
              <Chip variant="bold" color="neutral">
                Not in feed
              </Chip>
            )}
            {result.category && (
              <Chip variant="bold" color="neutral">
                {formatCategory(result.category)}
              </Chip>
            )}
            {status && (
              <Chip variant="bold" color={status === "block" ? "rose" : "lime"}>
                {status === "block" ? "Blocked" : "Allowed"}
              </Chip>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="danger" disabled={status === "block"} onClick={() => onAction("block")}>
            {status === "block" ? "Blocked" : "Block"}
          </Button>
          <Button variant="secondary" disabled={status === "allow"} onClick={() => onAction("allow")}>
            {status === "allow" ? "Allowed" : "Allow"}
          </Button>
          <Dropdown>
            <DropdownTrigger
              aria-label="More actions"
              className="inline-flex size-9 items-center justify-center rounded-lg border border-border-button-default bg-transparent text-text-primary hover:bg-background-secondary-hover"
            >
              <MoreHorizontal size={16} strokeWidth={1.6} aria-hidden="true" />
            </DropdownTrigger>
            <DropdownPopover
              aria-label="More actions"
              placement="bottom end"
              variant="compact"
              className="bui-scope w-[200px]"
            >
              <DropdownGroup>
                <DropdownItem onSelect={() => onAction("rule")} className="text-text-primary">
                  Create alert rule
                </DropdownItem>
                <DropdownItem onSelect={() => onAction("link")} className="text-text-primary">
                  Link to incident
                </DropdownItem>
                <DropdownItem onSelect={onExport} className="text-text-primary">
                  Export indicator card
                </DropdownItem>
              </DropdownGroup>
            </DropdownPopover>
          </Dropdown>
        </div>
      </div>

      <OverviewCard title="Summary">
        <dl className="m-0 grid grid-cols-1 gap-4 px-5 pb-5 sm:grid-cols-2 lg:grid-cols-4">
          <Fact label="Reputation">
            {result.found_in_feed
              ? `Confidence ${result.confidence} (${result.source})`
              : "No score: not in the curated feed"}
          </Fact>
          <Fact label="First seen">{result.first_seen ? new Date(result.first_seen).toLocaleString() : "Never"}</Fact>
          <Fact label="Last seen">{result.last_seen ? new Date(result.last_seen).toLocaleString() : "—"}</Fact>
          <Fact label="Alerts triggered">{result.related_alerts.length}</Fact>
        </dl>
        {(result.description || !result.found_in_feed) && (
          <p className="m-0 border-t border-border-table px-5 py-3 text-body-regular text-text-secondary">
            {result.description || "Not in the curated feed, so only workspace cross-references are shown below."}
          </p>
        )}
      </OverviewCard>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <RelatedList
          title="Related incidents"
          count={result.related_incidents.length}
          empty="No incidents involve this indicator."
        >
          <ul className="m-0 flex list-none flex-col p-0">
            {result.related_incidents.map((inc) => (
              <li key={inc.id} className="flex items-center gap-3 border-t border-border-table px-5 py-2.5">
                <span className="min-w-0 flex-1 truncate text-body-regular text-text-primary">{inc.title}</span>
                <Chip variant="bold" color={STATUS_CHIP[inc.status] ?? "neutral"}>
                  {STATUS_LABEL[inc.status] ?? inc.status}
                </Chip>
              </li>
            ))}
          </ul>
        </RelatedList>
        <RelatedList
          title="Recent alerts"
          count={result.related_alerts.length}
          empty="No alerts have fired for this indicator."
        >
          <ul className="m-0 flex list-none flex-col p-0">
            {result.related_alerts.map((a) => (
              <li key={a.id} className="flex items-center gap-3 border-t border-border-table px-5 py-2.5">
                <Chip variant="bold" color={SEVERITY_CHIP[a.severity] ?? "neutral"}>
                  {severityLabel(a.severity)}
                </Chip>
                <span className="min-w-0 flex-1 truncate text-body-regular text-text-primary">{a.title}</span>
                <span className="text-body-2-regular text-text-tertiary">
                  {new Date(a.created_at).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ul>
        </RelatedList>
      </div>
    </div>
  );
}
