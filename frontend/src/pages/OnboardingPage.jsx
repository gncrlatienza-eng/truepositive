import { useState } from "react";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import AuthModalShell from "../components/auth/AuthModalShell";
import OnboardingStep1 from "../components/onboarding/OnboardingStep1";
import OnboardingStep2 from "../components/onboarding/OnboardingStep2";
import OnboardingStep3 from "../components/onboarding/OnboardingStep3";
import { cx } from "@/utils/cx";

const STEPS = [
  { n: 1, title: "Account" },
  { n: 2, title: "Deploy" },
  { n: 3, title: "Integrate" },
];

// The three steps as one row: done steps show a check and can be revisited,
// the current one is highlighted, later ones wait.
function Stepper({ step, maxStep, onGo }) {
  return (
    <ol className="m-0 flex list-none items-center gap-2 p-0" aria-label="Setup progress">
      {STEPS.map((s, i) => {
        const done = s.n < step;
        const active = s.n === step;
        const reachable = s.n <= maxStep;
        return (
          <li key={s.n} className="flex items-center gap-2" aria-current={active ? "step" : undefined}>
            <button
              type="button"
              disabled={!reachable}
              onClick={() => onGo(s.n)}
              className={cx(
                "flex min-h-8 items-center gap-2 rounded-full border-0 bg-transparent px-1 text-body-medium",
                reachable ? "cursor-pointer" : "cursor-default",
                active ? "text-text-primary" : reachable ? "text-text-secondary" : "text-text-tertiary",
              )}
            >
              <span
                className={cx(
                  "flex size-6 items-center justify-center rounded-full text-caption-1-semibold",
                  active
                    ? "bg-accent-400 text-black"
                    : done
                      ? "bg-status-lime-background text-status-lime-text"
                      : "bg-background-tertiary-default text-text-secondary",
                )}
              >
                {done ? <Check size={14} strokeWidth={2} aria-hidden="true" /> : s.n}
              </span>
              <span className="hidden sm:inline">{s.title}</span>
            </button>
            {i < STEPS.length - 1 && <span aria-hidden="true" className="h-px w-6 bg-separator-border sm:w-10" />}
          </li>
        );
      })}
    </ol>
  );
}

export default function OnboardingPage() {
  const [step, setStep] = useState(1);
  const [maxStep, setMaxStep] = useState(1);
  const [agentId, setAgentId] = useState(null);
  const [agentPlatform, setAgentPlatform] = useState("windows");

  function goTo(n) {
    if (n <= maxStep) setStep(n);
  }

  function advance(n) {
    setStep(n);
    setMaxStep((m) => Math.max(m, n));
  }

  // Step 1 (account creation) is a card, like Login. Steps 2 and 3 need real
  // room (credentials, install instructions, source pickers), so they sit in
  // a wider page with the stepper above.
  if (step === 1) {
    return (
      <AuthModalShell wide>
        <OnboardingStep1 onNext={() => advance(2)} />
      </AuthModalShell>
    );
  }

  return (
    <div className="bui-scope min-h-screen bg-background-full text-text-primary">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-separator-border bg-background-full px-4 py-3 sm:px-8">
        <span className="text-title-3-medium">
          True<span className="text-accent-400">Positive</span>
        </span>
        <Stepper step={step} maxStep={maxStep} onGo={goTo} />
        <Link
          to="/"
          className="text-body-medium whitespace-nowrap text-text-secondary no-underline hover:text-text-primary"
        >
          <span className="hidden sm:inline">Exit setup</span>
          <span className="sm:hidden">Exit</span>
        </Link>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-8 sm:py-10">
        {step === 2 && (
          <OnboardingStep2
            onBack={() => goTo(1)}
            onNext={() => advance(3)}
            onAgentCreated={(agent) => {
              setAgentId(agent.id);
              setAgentPlatform(agent.platform);
            }}
          />
        )}
        {step === 3 && <OnboardingStep3 onBack={() => goTo(2)} agentId={agentId} platform={agentPlatform} />}
      </main>
    </div>
  );
}
