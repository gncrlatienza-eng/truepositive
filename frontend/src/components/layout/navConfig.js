import { Activity, AlertTriangle, Bell, FileBarChart2, FileText, Settings2, ShieldCheck } from "lucide-react";

// The app's destinations, grouped by job. One source for the sidebar, the
// phone drawer and the command palette, so they can't drift apart.
export const NAV_GROUPS = [
  {
    label: "Monitor",
    items: [
      { to: "/app", label: "Overview", icon: Activity, end: true },
      { to: "/app/logs", label: "Logs", icon: FileText },
      { to: "/app/alerts", label: "Alerts", icon: Bell, badgeKey: "critical" },
      { to: "/app/incidents", label: "Incidents", icon: AlertTriangle },
    ],
  },
  {
    label: "Insights",
    items: [
      { to: "/app/reports", label: "Reports", icon: FileBarChart2 },
      { to: "/app/intel", label: "Threat intel", icon: ShieldCheck },
    ],
  },
];

export const SETTINGS_ITEM = { to: "/settings", label: "Settings", icon: Settings2 };

export const ALL_NAV_ITEMS = [...NAV_GROUPS.flatMap((g) => g.items), SETTINGS_ITEM];
