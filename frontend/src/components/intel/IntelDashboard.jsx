import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMitreCoverage, getWorkspaceHits, listFeedIndicators } from "../../api/intel";
import { OverviewCard } from "../overview/OverviewCard";
import { riskBand } from "../incidents/incidentMeta";
import { Button } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import { Skeleton } from "@/components/base/skeleton/skeleton";
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from "@/components/base/table/table";
import { formatCategory } from "./intelUtils";

function ListSkeleton({ rows = 3 }) {
  return (
    <div className="flex flex-col gap-3 p-5 pt-1">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-9 w-full rounded-lg" />
      ))}
    </div>
  );
}

// Indicators the feed matched in this org's own logs: the part of the
// overview that is about you, so it comes first.
function EnvironmentHits({ hits, onLookup }) {
  return (
    <OverviewCard title="Seen in your environment" note="last 7 days">
      {hits === null ? (
        <ListSkeleton />
      ) : hits.length === 0 ? (
        <p className="m-0 px-5 pb-5 text-body-regular text-text-secondary">
          No feed indicators matched your logs in the last 7 days. None of the known-bad indicators in the feed have
          appeared in your environment.
        </p>
      ) : (
        <ul className="m-0 flex list-none flex-col p-0">
          {hits.map((h) => (
            <li
              key={`${h.type}-${h.value}`}
              className="flex items-center gap-3 border-t border-border-table px-5 py-2.5"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate font-mono text-body-regular text-text-primary">{h.value}</div>
                <div className="truncate text-body-2-regular text-text-tertiary">
                  {formatCategory(h.category)} · {h.alert_count} {h.alert_count === 1 ? "alert" : "alerts"}
                  {h.last_seen ? ` · last seen ${new Date(h.last_seen).toLocaleDateString()}` : ""}
                </div>
              </div>
              <Button variant="secondary" size="small" onClick={() => onLookup(h.type, h.value)}>
                View
              </Button>
            </li>
          ))}
        </ul>
      )}
    </OverviewCard>
  );
}

function TopRisk({ indicators, onLookup }) {
  return (
    <OverviewCard title="Highest-risk indicators">
      {indicators.length === 0 ? (
        <ListSkeleton />
      ) : (
        <ul className="m-0 flex list-none flex-col p-0">
          {indicators.map((i) => {
            const band = riskBand(i.score);
            return (
              <li key={`${i.type}-${i.value}`} className="border-t border-border-table">
                <button
                  type="button"
                  onClick={() => onLookup(i.type, i.value)}
                  className="flex min-h-11 w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-5 py-2 text-left outline-none hover:bg-background-secondary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-inset"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-mono text-body-regular text-text-primary">{i.value}</span>
                    <span className="block truncate text-body-2-regular text-text-tertiary">
                      {formatCategory(i.category)}
                    </span>
                  </span>
                  <Chip variant="bold" color={band.chip}>
                    {i.score}
                  </Chip>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </OverviewCard>
  );
}

function Categories({ counts }) {
  const max = Math.max(1, ...counts.map((c) => c.count));
  return (
    <OverviewCard title="Indicator categories">
      {counts.length === 0 ? (
        <ListSkeleton rows={4} />
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 px-5 pb-5">
          {counts.map((c) => (
            <li key={c.category} className="flex items-center gap-3">
              <span className="min-w-0 flex-1 truncate text-body-regular text-text-primary">
                {formatCategory(c.category)}
              </span>
              <span className="h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-background-tertiary-default">
                <span
                  className="block h-full rounded-full bg-accent-400"
                  style={{ width: `${Math.round((c.count / max) * 100)}%` }}
                />
              </span>
              <span className="w-6 shrink-0 text-right text-body-2-regular text-text-secondary tabular-nums">
                {c.count}
              </span>
            </li>
          ))}
        </ul>
      )}
    </OverviewCard>
  );
}

// Which MITRE ATT&CK techniques the org's detection rules cover. It lives on
// the overview (not next to a single lookup) because it is about the rules,
// not the indicator.
function MitreCoverage() {
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    getMitreCoverage()
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data) return null;
  const { tactics, techniques } = data;
  const total = tactics.reduce((s, t) => s + t.techniques_total, 0);
  const covered = tactics.reduce((s, t) => s + t.techniques_covered, 0);

  return (
    <OverviewCard
      title="MITRE ATT&CK coverage"
      note={`${covered} of ${total} techniques covered`}
      action={
        <Button variant="secondary" size="small" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? "Hide" : "Show"}
        </Button>
      }
    >
      {open && (
        <>
          <ul className="m-0 flex list-none gap-3 overflow-x-auto p-0 px-5 pb-4">
            {tactics.map((t) => {
              const pct = t.techniques_total ? t.techniques_covered / t.techniques_total : 0;
              return (
                <li key={t.tactic} className="flex w-20 shrink-0 flex-col items-center gap-1.5">
                  <span className="text-center text-caption-1-medium text-text-secondary">{t.tactic}</span>
                  <span
                    className="flex size-14 items-center justify-center rounded-xl border border-border-table text-body-medium text-text-primary"
                    style={{ background: pct > 0 ? `rgb(0 212 255 / ${0.1 + pct * 0.45})` : undefined }}
                  >
                    {t.techniques_covered}/{t.techniques_total}
                  </span>
                </li>
              );
            })}
          </ul>
          {techniques.length === 0 ? (
            <p className="m-0 px-5 pb-5 text-body-regular text-text-secondary">
              Tag your detection rules with MITRE technique IDs to light this up.{" "}
              <Link to="/settings?tab=rules" className="text-accent-400">
                Go to Settings → Rules
              </Link>
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table aria-label="Covered MITRE techniques" size="sm" className="tp-quiet-table">
                <TableHeader>
                  <TableColumn id="id" isRowHeader>
                    Technique
                  </TableColumn>
                  <TableColumn id="name">Name</TableColumn>
                  <TableColumn id="tactic">Tactic</TableColumn>
                  <TableColumn id="rules">Rules</TableColumn>
                  <TableColumn id="alerts">Alerts</TableColumn>
                </TableHeader>
                <TableBody items={techniques.map((t) => ({ ...t, id: t.technique_id }))}>
                  {(row) => (
                    <TableRow id={row.id}>
                      <TableCell>
                        <span className="font-mono text-text-primary">{row.technique_id}</span>
                      </TableCell>
                      <TableCell>
                        <span className="text-text-primary">{row.technique_name || "—"}</span>
                      </TableCell>
                      <TableCell>
                        <span className="text-text-secondary">{row.tactic || "—"}</span>
                      </TableCell>
                      <TableCell>
                        <span className="tabular-nums" title={row.rules.join(", ")}>
                          {row.rule_count}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="tabular-nums">{row.alert_count}</span>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </>
      )}
    </OverviewCard>
  );
}

// The page when nothing is being looked up: what the feed saw in this org
// first, then the feed itself, then rule coverage. Reports its feed counts up
// so the page header can show them once.
export default function IntelDashboard({ onLookup, onFeedCounts }) {
  const [feed, setFeed] = useState([]);
  const [hits, setHits] = useState(null);

  useEffect(() => {
    listFeedIndicators()
      .then((list) => {
        setFeed(list);
        onFeedCounts?.(list.reduce((acc, i) => ({ ...acc, [i.type]: (acc[i.type] || 0) + 1 }), {}));
      })
      .catch(() => setFeed([]));
    getWorkspaceHits(7)
      .then(setHits)
      .catch(() => setHits([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const categoryCounts = Object.entries(
    feed.reduce((acc, i) => ({ ...acc, [i.category]: (acc[i.category] || 0) + 1 }), {}),
  )
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);
  const topRisk = [...feed].sort((a, b) => b.score - a.score).slice(0, 8);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <EnvironmentHits hits={hits} onLookup={onLookup} />
        <div className="flex flex-col gap-4">
          <TopRisk indicators={topRisk} onLookup={onLookup} />
          <Categories counts={categoryCounts} />
        </div>
      </div>
      <MitreCoverage />
    </div>
  );
}
