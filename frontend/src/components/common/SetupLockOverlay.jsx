import { Link, useNavigate } from "react-router-dom";
import { Check, FileText, ListChecks, Lock, Monitor } from "lucide-react";
import { useSetupStatus } from "../../hooks/useSetupStatus";
import { Button } from "@/components/base/buttons/button";
import { ProgressBar } from "@/components/base/progress/progress";
import { Spinner } from "@/components/base/spinner/spinner";

// Contextual headline for whichever setup step is still outstanding — e.g.
// a page with an agent+source but no rule yet gets a different message than
// a page with nothing deployed at all, rather than one generic line.
//
// Deliberately has no "agent currently offline" entry — that case doesn't
// use this full-block modal at all (see AgentOfflineBanner below). These
// three are all genuine first-time-setup gaps (agent/source/rule never
// done at all), which is the only situation where blocking the whole page
// behind "Setup required" actually makes sense — there's truly nothing to
// show yet.
const PENDING_HEADLINE = {
  agent: {
    title: "No agent deployed yet",
    subtitle: "Nothing here will reflect real activity until an agent connects.",
  },
  source: {
    title: "No log source configured yet",
    subtitle: "The agent is connected, but hasn't been told what to collect.",
  },
  rule: {
    title: "No detection rule enabled yet",
    subtitle: "Logs are flowing in — finish setup by enabling at least one rule.",
  },
};

const STEP_ICONS = { agent: Monitor, source: FileText, rule: ListChecks };

// A step's icon, or a check once it is done.
function StepIconBadge({ step }) {
  const Icon = step.done ? Check : STEP_ICONS[step.key];
  return (
    <span
      className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${
        step.done
          ? "bg-status-lime-background text-status-lime-text"
          : "bg-status-cyan-background text-status-cyan-text"
      }`}
    >
      <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
    </span>
  );
}

const PANEL = "bui-scope w-full rounded-2xl border border-border-table bg-background-secondary-default shadow-xl";

// The full checklist, used on the Overview, where setup actually happens
// (every step links out to Settings from here).
function HeroPanel({ steps, headline, doneCount }) {
  return (
    <div className={`${PANEL} max-h-[92%] max-w-xl overflow-y-auto p-6 sm:p-8`}>
      <img src="/tp-logo.png" alt="" width={40} height={40} className="mb-4" />
      <h2 className="m-0 text-title-2-semibold text-text-primary">{headline?.title || "Finish setting up"}</h2>
      <p className="mt-1 mb-5 text-body-regular text-text-secondary">
        {headline?.subtitle || "Complete these steps and this page will start showing real data."}
      </p>

      <ProgressBar
        aria-label="Setup progress"
        value={doneCount}
        maxValue={steps.length}
        valueLabel={`${doneCount} of ${steps.length} done`}
        label="Setup"
        showValueLabel
        className="mb-5"
      />

      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {steps.map((s) => (
          <li
            key={s.key}
            className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 ${
              s.done ? "border-transparent opacity-60" : "border-border-table bg-background-primary-default"
            }`}
          >
            <StepIconBadge step={s} />
            <div className="min-w-0 flex-1 basis-48">
              <div className={`text-body-medium text-text-primary ${s.done ? "line-through" : ""}`}>{s.label}</div>
              <div className="text-body-2-regular text-text-tertiary">{s.why}</div>
            </div>
            {!s.done && (
              <Link
                to={s.to}
                className="inline-flex min-h-8 items-center rounded-lg border border-border-button-default px-3 text-body-medium whitespace-nowrap text-text-primary no-underline hover:bg-background-secondary-hover"
              >
                {s.cta} →
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

// Shown while useSetupStatus's very first check is still in flight: before
// it resolves there's no way to know whether the page should show live data
// or the locked panel, so wait rather than flash the wrong one. Only on
// initial mount, not on later polls.
function LoadingPanel() {
  return (
    <div className={`${PANEL} flex max-w-xs items-center justify-center gap-3 p-6`}>
      <Spinner size="sm" aria-label="Checking agent status" />
      <span className="text-body-regular text-text-secondary">Checking agent status…</span>
    </div>
  );
}

// The lighter treatment for secondary pages (Logs/Alerts/...): the full
// checklist lives on Overview, so this explains why the page is empty and
// points back to the one place setup happens.
function CompactPanel({ headline, doneCount, totalSteps }) {
  const navigate = useNavigate();
  return (
    <div className={`${PANEL} max-w-md p-6 text-center sm:p-8`}>
      <span className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-status-cyan-background text-status-cyan-text">
        <Lock size={22} strokeWidth={1.6} aria-hidden="true" />
      </span>
      <h3 className="m-0 text-headline-medium text-text-primary">{headline?.title || "Setup required"}</h3>
      <p className="mt-1 mb-5 text-body-regular text-text-secondary">
        {headline?.subtitle || "This page will start showing real data once setup is complete."}
      </p>
      <Button className="w-full" onClick={() => navigate("/app")}>
        Finish setup on Overview
      </Button>
      <p className="mt-3 mb-0 text-body-2-regular text-text-tertiary">
        {doneCount} of {totalSteps} steps done
      </p>
    </div>
  );
}

// Not the same situation as the full-block panels above, deliberately: once
// an org has genuinely finished setup, the agent later going offline
// shouldn't regress the page to looking like setup was never done. What was
// already collected is still real, so this is a quiet notice, not a lock.
// Orange, not red: agents being offline is a system state, and red is kept
// for critical security alerts (same rule as the Overview's status line).
function AgentOfflineBanner() {
  return (
    <div className="bui-scope mx-4 mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-border-table bg-background-secondary-default px-4 py-3 sm:mx-6">
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-status-orange-text" />
      <span className="text-body-medium text-text-primary">Agent offline</span>
      <span className="min-w-52 flex-1 text-body-2-regular text-text-secondary">
        You&rsquo;re looking at data from its last connection. Relaunch the agent on its host to resume live collection.
      </span>
      <Link
        to="/settings"
        className="inline-flex min-h-6 items-center max-sm:min-h-8 shrink-0 text-body-2-medium text-accent-400 no-underline hover:text-accent-300"
      >
        Settings →
      </Link>
    </div>
  );
}

// Wraps a page's content: blurred, dimmed, and non-interactive ("locked")
// behind a centered "Get set up" panel until an org has deployed an agent,
// added a log source, and enabled a rule for the *first* time. `variant="hero"`
// (Overview — the full checklist) or `"compact"` (Logs/Alerts — a one-line
// nudge back to Overview, since repeating the whole checklist on every page
// was noisy). Once that first-time setup is genuinely done, an agent going
// offline afterward no longer blocks the page at all — see
// AgentOfflineBanner above.
// `hideOfflineBanner`: the page shows the agent-offline state itself (the
// Overview folds it into its status strip), so the top banner would repeat it.
export function SetupLockOverlay({ children, variant = "hero", hideOfflineBanner = false }) {
  const { loading, ready, steps, hasAnyAgent } = useSetupStatus();
  const firstPending = steps.find((s) => !s.done);
  // The one already-completed-setup case: an agent was deployed before
  // (hasAnyAgent) and is the only outstanding step (source/rule are still
  // genuinely done) — that's "temporarily offline," not "never set up."
  // Everything else missing (agent never deployed at all, or source/rule
  // never done) is real first-time setup and still gets the full block.
  const agentOfflineOnly = !loading && !ready && firstPending?.key === "agent" && hasAnyAgent;
  const trulyLocked = !loading && !ready && !agentOfflineOnly;
  // Blur+cover while still checking, or genuinely not set up yet — children
  // stay inert (pointer-events: none) in both. Not for agentOfflineOnly:
  // that case shows real content plus a banner, see below.
  const covered = loading || trulyLocked;
  const headline = firstPending && PENDING_HEADLINE[firstPending.key];
  const doneCount = steps.filter((s) => s.done).length;

  return (
    <div style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      {agentOfflineOnly && !hideOfflineBanner && <AgentOfflineBanner />}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          filter: covered ? "blur(6px)" : "none",
          opacity: covered ? 0.5 : 1,
          pointerEvents: covered ? "none" : "auto",
          userSelect: covered ? "none" : "auto",
          transition: "filter 200ms ease-out, opacity 200ms ease-out",
        }}
        aria-hidden={covered ? true : undefined}
      >
        {/* `children` can be a plain node, or a render function receiving
            { agentOfflineOnly } for pages that want to visually de-emphasize
            their own "live" surface (Overview's KPIs/charts/breakdowns,
            Logs'/Alerts' filter+table) without a second, duplicate
            useSetupStatus() poll to get that flag. */}
        {typeof children === "function" ? children({ agentOfflineOnly }) : children}
      </div>

      {covered && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 10,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
            background: "rgba(0, 0, 0, 0.45)",
          }}
        >
          {loading ? (
            <LoadingPanel />
          ) : variant === "compact" ? (
            <CompactPanel headline={headline} doneCount={doneCount} totalSteps={steps.length} />
          ) : (
            <HeroPanel steps={steps} headline={headline} doneCount={doneCount} />
          )}
        </div>
      )}
    </div>
  );
}
