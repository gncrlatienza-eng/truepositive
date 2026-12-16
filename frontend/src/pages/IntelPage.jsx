import { useEffect, useState } from "react";
import { getFeedInfo, lookupIoc } from "../api/intel";
import { useToast } from "../components/common/Toast";
import { SetupLockOverlay } from "../components/common/SetupLockOverlay";
import IndicatorResult from "../components/intel/IndicatorResult";
import IntelDashboard from "../components/intel/IntelDashboard";
import { BlockAllowDialog, CreateRuleDialog, LinkIncidentDialog } from "../components/intel/IntelDialogs";
import { IOC_TYPES, MAX_RECENT, downloadBlob, loadRecent, saveRecent } from "../components/intel/intelUtils";
import { cx } from "@/utils/cx";
import { Button } from "@/components/base/buttons/button";
import { SearchField } from "@/components/base/search-field/search-field";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control/segmented-control";

export default function IntelPage() {
  const [type, setType] = useState("ip");
  const [value, setValue] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [feedInfo, setFeedInfo] = useState(null);
  const [feedCounts, setFeedCounts] = useState(null);
  const [recent, setRecent] = useState(loadRecent);
  const [dialog, setDialog] = useState(null); // "block" | "allow" | "rule" | "link" | null
  const showToast = useToast();

  useEffect(() => {
    getFeedInfo()
      .then(setFeedInfo)
      .catch(() => {});
  }, []);

  async function runLookup(lookupType = type, lookupValue = value) {
    const v = lookupValue.trim();
    if (!v) return;
    setType(lookupType);
    setValue(v);
    setLoading(true);
    try {
      const r = await lookupIoc(lookupType, v);
      setResult(r);
      setRecent((prev) => {
        const next = [v, ...prev.filter((x) => x !== v)].slice(0, MAX_RECENT);
        saveRecent(next);
        return next;
      });
    } catch {
      showToast("Lookup failed.", "error");
    } finally {
      setLoading(false);
    }
  }

  function exportIndicatorCard() {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: "application/json" });
    downloadBlob(blob, `${result.type}_${result.value}_summary.json`);
  }

  const ioc = result ? { type: result.type, value: result.value, category: result.category } : null;
  const counts = feedCounts
    ? `${feedCounts.ip || 0} IPs · ${feedCounts.domain || 0} domains · ${feedCounts.hash || 0} file hashes`
    : null;

  return (
    <SetupLockOverlay variant="compact">
      {({ agentOfflineOnly }) => (
        <div className="bui-scope flex min-h-0 flex-1 flex-col overflow-hidden">
          <header className="flex flex-col gap-4 border-b border-separator-border px-4 pt-6 pb-5 sm:px-6">
            <div className="min-w-0">
              <h1 className="text-title-1-semibold text-text-primary">Threat intel</h1>
              {feedInfo && (
                <p className="mt-1 text-body-regular text-text-secondary">
                  {feedInfo.name} · {feedInfo.size} indicators{counts ? ` (${counts})` : ""} ·{" "}
                  {feedInfo.type === "static" ? "static feed, no auto-refresh" : feedInfo.type}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <SegmentedControl
                aria-label="Indicator type"
                selectedKeys={[type]}
                onSelectionChange={(keys) => {
                  const next = [...keys][0];
                  if (next) setType(String(next));
                }}
              >
                {IOC_TYPES.map((t) => (
                  <SegmentedControlItem key={t.value} id={t.value}>
                    {t.label}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
              <SearchField
                className="min-w-[220px] flex-1 sm:max-w-xl"
                aria-label="Indicator to look up"
                placeholder="IP, domain or file hash"
                value={value}
                onChange={setValue}
                onSubmit={() => runLookup()}
              />
              <Button disabled={loading || !value.trim()} onClick={() => runLookup()}>
                {loading ? "Looking up…" : "Look up"}
              </Button>
            </div>

            {recent.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-body-2-regular text-text-tertiary">Recent</span>
                {recent.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => runLookup(type, v)}
                    className="min-h-8 cursor-pointer rounded-full border border-border-button-default bg-transparent px-3 font-mono text-body-2-regular text-text-primary outline-none hover:bg-background-secondary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                  >
                    {v}
                  </button>
                ))}
              </div>
            )}
          </header>

          {/* Everything below reflects this org's own recent logs and alerts,
              so while the agent is offline it loses its colour (grayscale
              only, so text keeps its contrast). */}
          <div
            className={cx(
              "flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pt-5 pb-8 transition-[filter] duration-200 sm:px-6",
              agentOfflineOnly && "grayscale-[65%]",
            )}
          >
            <div key={result ? `${result.type}-${result.value}` : "overview"} className="tp-mini-pane-enter">
              {result ? (
                <IndicatorResult
                  result={result}
                  onBack={() => setResult(null)}
                  onAction={setDialog}
                  onExport={exportIndicatorCard}
                />
              ) : (
                <IntelDashboard onLookup={runLookup} onFeedCounts={setFeedCounts} />
              )}
            </div>
          </div>

          <BlockAllowDialog
            open={dialog === "block"}
            kind="block"
            ioc={ioc}
            onClose={() => setDialog(null)}
            onConfirmed={() => runLookup()}
          />
          <BlockAllowDialog
            open={dialog === "allow"}
            kind="allow"
            ioc={ioc}
            onClose={() => setDialog(null)}
            onConfirmed={() => runLookup()}
          />
          <CreateRuleDialog
            open={dialog === "rule"}
            ioc={ioc}
            onClose={() => setDialog(null)}
            onConfirmed={() => runLookup()}
          />
          <LinkIncidentDialog
            open={dialog === "link"}
            ioc={ioc}
            onClose={() => setDialog(null)}
            onConfirmed={() => runLookup()}
          />
        </div>
      )}
    </SetupLockOverlay>
  );
}
