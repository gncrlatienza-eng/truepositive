import { useState } from "react";
import { Link2, RefreshCw, Sparkles, UserPlus } from "lucide-react";
import { OverviewCard } from "../overview/OverviewCard";
import { Button } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import { Tab, TabList, Tabs } from "@/components/base/tabs/tabs";
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from "@/components/base/table/table";

// Small previews of four screens, drawn with the app's own chips, buttons and
// tables. Each follows the matching screen in the product (the alert window,
// the incident window, the report comparison, an indicator lookup). The tab
// switch is the visitor's own action and the only motion here; the previews
// themselves are inert.

const TABS = [
  { id: "alerts", label: "Alerts" },
  { id: "incidents", label: "Incidents" },
  { id: "reports", label: "Reports" },
  { id: "intel", label: "Threat intel" },
];

const COPY = {
  alerts: {
    title: "Alerts that explain themselves",
    body: "Every alert shows the event behind it, what the MITRE technique means, and what to check next. Acknowledge it, escalate it, or link it to an incident.",
  },
  incidents: {
    title: "Incidents with a full history",
    body: "Group related alerts into one incident with a status, an owner and a response deadline. Every change is recorded, so you can see who did what and when.",
  },
  reports: {
    title: "Reports written every night",
    body: "Daily, weekly, monthly and compliance reports compare each period with the one before and export to PDF.",
  },
  intel: {
    title: "Threat intel checked against your logs",
    body: "Look up an IP, domain or file hash. TruePositive checks it against a curated feed and shows every log, alert and incident it appears in.",
  },
};

function Facts({ children }) {
  return <p className="m-0 text-body-2-regular text-text-tertiary">{children}</p>;
}

function LogBlock({ children }) {
  return (
    <div className="rounded-xl border border-border-table bg-background-primary-default p-3 font-mono text-body-2-regular whitespace-pre-wrap text-text-primary">
      {children}
    </div>
  );
}

function AlertsPane() {
  return (
    <div className="flex flex-col gap-4 p-5 pt-4">
      <h4 className="m-0 text-headline-medium text-text-primary">New account added to Administrators</h4>
      <div className="flex flex-wrap items-center gap-2">
        <Chip variant="bold" color="rose">
          Critical
        </Chip>
        <Chip variant="bold" color="neutral">
          Open
        </Chip>
      </div>
      <Facts>New admin account created · WIN-SOC-01 · 09:41 · T1136.001 Create Account: Local</Facts>
      <LogBlock>
        4732 A member was added to a security-enabled local group{"\n"}member=svc_backup2 group=Administrators
      </LogBlock>
      <div className="flex flex-wrap gap-2">
        <Button>Acknowledge</Button>
        <Button variant="secondary">Resolve</Button>
        <Button variant="secondary">Link to incident</Button>
      </div>
    </div>
  );
}

const HISTORY = [
  [Sparkles, "Created from alert: Repeated failed sign-ins", "09:28"],
  [UserPlus, "Assigned to mreyes", "09:30"],
  [Link2, "Linked alert: Hidden, encoded PowerShell command", "09:32"],
  [RefreshCw, "Status changed to investigating", "09:41"],
];

function IncidentsPane() {
  return (
    <div className="flex flex-col gap-4 p-5 pt-4">
      <h4 className="m-0 text-headline-medium text-text-primary">Password guessing on WIN-SOC-01</h4>
      <div className="flex flex-wrap items-center gap-2">
        <Chip variant="bold" color="orange">
          Investigating
        </Chip>
        <Chip variant="bold" color="orange">
          Risk 62 · Elevated
        </Chip>
        <span className="text-body-2-medium text-text-secondary">3h 12m left on SLA</span>
      </div>
      <Facts>Created 09:28 · Assigned to mreyes</Facts>
      <ol className="m-0 flex list-none flex-col p-0">
        {HISTORY.map(([Icon, what, time], i) => (
          <li key={time} className="relative flex gap-3 pb-3 last:pb-0">
            {i < HISTORY.length - 1 && (
              <span aria-hidden="true" className="absolute top-6 bottom-0 left-3 w-px bg-border-table" />
            )}
            <span className="z-10 flex size-6 shrink-0 items-center justify-center rounded-full border border-border-table bg-background-secondary-default text-text-secondary">
              <Icon size={12} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-body-regular text-text-primary">{what}</div>
              <div className="text-body-2-regular text-text-tertiary">{time}</div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

const REPORT_ROWS = [
  { id: "events", metric: "Events ingested", now: "18,204", before: "16,190", change: "▲ 12%", tone: "neutral" },
  { id: "alerts", metric: "Alerts created", now: "41", before: "52", change: "▼ 21%", tone: "lime" },
  { id: "critical", metric: "Critical alerts", now: "2", before: "5", change: "▼ 60%", tone: "lime" },
  { id: "triage", metric: "Mean time to triage", now: "14 min", before: "31 min", change: "▼ 55%", tone: "lime" },
];

function ReportsPane() {
  return (
    <div className="flex flex-col gap-3 pt-4">
      <h4 className="m-0 px-5 text-headline-medium text-text-primary">Weekly report, Oct 27 to Nov 2</h4>
      <Table aria-label="Weekly report comparison" size="sm" className="tp-quiet-table">
        <TableHeader>
          <TableColumn id="metric" isRowHeader>
            Metric
          </TableColumn>
          <TableColumn id="now">
            <span className="block text-right">This week</span>
          </TableColumn>
          <TableColumn id="before">
            <span className="block text-right">Last week</span>
          </TableColumn>
          <TableColumn id="change">
            <span className="block text-right">Change</span>
          </TableColumn>
        </TableHeader>
        <TableBody items={REPORT_ROWS}>
          {(r) => (
            <TableRow id={r.id}>
              <TableCell>
                <span className="text-text-primary">{r.metric}</span>
              </TableCell>
              <TableCell>
                <span className="block text-right font-medium tabular-nums text-text-primary">{r.now}</span>
              </TableCell>
              <TableCell>
                <span className="block text-right tabular-nums text-text-secondary">{r.before}</span>
              </TableCell>
              <TableCell>
                <span className="flex justify-end">
                  <Chip variant="bold" color={r.tone}>
                    {r.change}
                  </Chip>
                </span>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}

function IntelPane() {
  return (
    <div className="flex flex-col gap-4 p-5 pt-4">
      <h4 className="m-0 font-mono text-headline-medium text-text-primary">203.0.113.47</h4>
      <div className="flex flex-wrap items-center gap-2">
        <Chip variant="bold" color="rose">
          Risk 85 · High
        </Chip>
        <Chip variant="bold" color="neutral">
          Password spraying source
        </Chip>
      </div>
      <dl className="m-0 grid grid-cols-2 gap-4">
        {[
          ["Seen in your logs", "14 events, 1 device"],
          ["First seen", "Today, 09:14"],
          ["Alerts", "1: Repeated failed sign-ins"],
          ["Incidents", "1: Password guessing on WIN-SOC-01"],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col gap-0.5">
            <dt className="text-body-2-regular text-text-tertiary">{label}</dt>
            <dd className="m-0 text-body-regular text-text-primary">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const PANES = { alerts: AlertsPane, incidents: IncidentsPane, reports: ReportsPane, intel: IntelPane };

export default function FeatureTabs() {
  const [active, setActive] = useState("alerts");
  const Pane = PANES[active];
  return (
    <div className="lp-tabs">
      <div className="bui-scope">
        <Tabs selectedKey={active} onSelectionChange={(key) => setActive(String(key))}>
          <TabList aria-label="Product screens" className="max-w-md">
            {TABS.map((t) => (
              <Tab key={t.id} id={t.id}>
                {t.label}
              </Tab>
            ))}
          </TabList>
        </Tabs>
      </div>
      <div className="lp-tabs-body">
        <div className="lp-tabs-copy">
          <h3>{COPY[active].title}</h3>
          <p>{COPY[active].body}</p>
        </div>
        <div key={active} className="bui-scope tp-mini-pane-enter" aria-label={`${COPY[active].title} preview`} inert>
          <OverviewCard>
            <Pane />
          </OverviewCard>
        </div>
      </div>
    </div>
  );
}
