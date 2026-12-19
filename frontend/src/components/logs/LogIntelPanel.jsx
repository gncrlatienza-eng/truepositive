import { useEffect, useMemo, useState } from "react";
import { ShieldQuestion } from "lucide-react";
import { CopyButton } from "../common/CopyButton";
import { extractIndicators } from "../../utils/iocExtract";
import { lookupIoc } from "../../api/intel";
import { createWhitelistEntry } from "../../api/whitelist";
import { formatTimestamp } from "../../utils/format";
import { riskBand } from "../incidents/incidentMeta";
import { useToast } from "../common/Toast";
import { Button } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import { Skeleton } from "@/components/base/skeleton/skeleton";

// Threat-intel enrichment for the indicators (IPs, domains, hashes) found in
// a log message: each is looked up against the curated feed and this org's
// own logs, and can be blocked or allowed from here.

const TYPE_LABEL = { ip: "IP", domain: "Domain", hash: "Hash" };

function IndicatorSkeleton({ type, value }) {
  return (
    <li className="flex flex-col gap-2 rounded-xl border border-border-table bg-background-primary-default p-3">
      <div className="flex items-center gap-2">
        <Chip variant="bold" color="neutral">
          {TYPE_LABEL[type]}
        </Chip>
        <span className="font-mono text-body-2-regular text-text-primary">{value}</span>
      </div>
      <Skeleton className="h-3 w-2/3 rounded" />
      <Skeleton className="h-3 w-2/5 rounded" />
    </li>
  );
}

function IndicatorResult({ type, value, data, onWhitelist, whitelisting }) {
  const found = data.found_in_feed;
  const band = found ? riskBand(data.score) : null;
  const status = data.whitelist_status;

  return (
    <li className="flex flex-col gap-2 rounded-xl border border-border-table bg-background-primary-default p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Chip variant="bold" color="neutral">
          {TYPE_LABEL[type]}
        </Chip>
        <span className="min-w-0 flex-1 font-mono text-body-2-regular break-all text-text-primary">{value}</span>
        <CopyButton value={value} />
        {found ? (
          <Chip variant="bold" color={band.chip}>
            Risk {data.score} · {band.label}
          </Chip>
        ) : (
          <Chip variant="bold" color="neutral">
            Not in feed
          </Chip>
        )}
      </div>

      {found && (data.category || data.description) && (
        <p className="m-0 text-body-2-regular text-text-secondary">
          {data.category && <span className="capitalize">{data.category.replace(/_/g, " ")}</span>}
          {data.description && <span>{data.category ? ` — ${data.description}` : data.description}</span>}
        </p>
      )}

      <p className="m-0 text-body-2-regular text-text-tertiary">
        {data.log_count > 0 ? (
          <>
            Seen {data.log_count} {data.log_count === 1 ? "time" : "times"} in your logs
            {data.first_seen && <> · first {formatTimestamp(data.first_seen)}</>}
            {data.last_seen && <> · last {formatTimestamp(data.last_seen)}</>}
          </>
        ) : (
          "Not seen elsewhere in your logs"
        )}
        {data.related_alerts?.length > 0 &&
          ` · ${data.related_alerts.length} related ${data.related_alerts.length === 1 ? "alert" : "alerts"}`}
        {data.related_incidents?.length > 0 &&
          ` · ${data.related_incidents.length} related ${data.related_incidents.length === 1 ? "incident" : "incidents"}`}
      </p>

      {status ? (
        <Chip variant="bold" color={status === "block" ? "rose" : "lime"} className="self-start">
          {status === "block" ? "Blocked" : "Allowed"}
        </Chip>
      ) : (
        onWhitelist && (
          <div className="flex gap-2">
            <Button variant="danger" size="small" disabled={whitelisting} onClick={() => onWhitelist("block")}>
              Block
            </Button>
            <Button variant="secondary" size="small" disabled={whitelisting} onClick={() => onWhitelist("allow")}>
              Allow
            </Button>
          </div>
        )
      )}
    </li>
  );
}

export function LogIntelPanel({ open, text }) {
  const indicators = useMemo(() => extractIndicators(text), [text]);
  const [results, setResults] = useState({});
  const [whitelisting, setWhitelisting] = useState(null);
  const showToast = useToast();

  useEffect(() => {
    if (!open) return;
    const found = extractIndicators(text);
    if (found.length === 0) {
      setResults({});
      return;
    }
    const initial = {};
    found.forEach((ind) => {
      initial[`${ind.type}:${ind.value}`] = { status: "loading" };
    });
    setResults(initial);

    found.forEach((ind) => {
      const key = `${ind.type}:${ind.value}`;
      lookupIoc(ind.type, ind.value)
        .then((data) => setResults((prev) => ({ ...prev, [key]: { status: "done", data } })))
        .catch(() => setResults((prev) => ({ ...prev, [key]: { status: "error" } })));
    });
  }, [open, text]);

  async function handleWhitelist(key, type, value, kind) {
    setWhitelisting(key);
    try {
      await createWhitelistEntry({ type, value, kind, reason: "Added from threat intel enrichment" });
      setResults((prev) => ({
        ...prev,
        [key]: { ...prev[key], data: { ...prev[key].data, whitelist_status: kind } },
      }));
      showToast(`${value} added to the ${kind === "block" ? "blocklist" : "allowlist"}.`, "success");
    } catch {
      showToast(`Could not ${kind} that indicator.`, "error");
    } finally {
      setWhitelisting(null);
    }
  }

  if (indicators.length === 0) {
    return (
      <p className="m-0 flex items-center gap-2 text-body-regular text-text-secondary">
        <ShieldQuestion size={16} strokeWidth={1.6} aria-hidden="true" />
        No IP, domain or file-hash values found in this log to check.
      </p>
    );
  }

  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {indicators.map((ind) => {
        const key = `${ind.type}:${ind.value}`;
        const result = results[key];
        if (!result || result.status === "loading") {
          return <IndicatorSkeleton key={key} type={ind.type} value={ind.value} />;
        }
        if (result.status === "error") {
          return (
            <li key={key} className="text-body-2-regular text-text-tertiary">
              Could not look up {ind.value}.
            </li>
          );
        }
        return (
          <IndicatorResult
            key={key}
            type={ind.type}
            value={ind.value}
            data={result.data}
            whitelisting={whitelisting === key}
            onWhitelist={(kind) => handleWhitelist(key, ind.type, ind.value, kind)}
          />
        );
      })}
    </ul>
  );
}
