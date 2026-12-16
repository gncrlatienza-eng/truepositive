import { NavLink } from "react-router-dom";
import {
  Activity,
  FileText,
  Bell,
  AlertTriangle,
  FileBarChart2,
  ShieldCheck,
  Settings2,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { theme } from "../../styles/theme";
import { Counter } from "@/components/base/badges/counter";
import { cx } from "@/utils/cx";

const ICON_PROPS = { size: 20, strokeWidth: 1.6, "aria-hidden": true };

const ICONS = {
  dashboard: Activity,
  logs: FileText,
  alerts: Bell,
  incidents: AlertTriangle,
  reports: FileBarChart2,
  intel: ShieldCheck,
  settings: Settings2,
};

function navItems(criticalCount) {
  return [
    { to: "/app", label: "Overview", icon: "dashboard", end: true },
    { to: "/app/logs", label: "Logs", icon: "logs" },
    { to: "/app/alerts", label: "Alerts", icon: "alerts", badge: criticalCount > 0 ? criticalCount : null },
    { to: "/app/incidents", label: "Incidents", icon: "incidents" },
    { to: "/app/reports", label: "Reports", icon: "reports" },
    { to: "/app/intel", label: "Threat intel", icon: "intel" },
    { to: "/settings", label: "Settings", icon: "settings" },
  ];
}

// Shared by the desktop rail and the phone drawer.
export function NavList({ collapsed = false, criticalCount, onNavigate }) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {navItems(criticalCount).map((item) => {
        const Icon = ICONS[item.icon];
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            title={item.label}
            onClick={onNavigate}
            className={({ isActive }) =>
              cx(
                "relative flex items-center gap-3 rounded-xl text-body-medium no-underline outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                collapsed ? "justify-center px-1 py-2.5" : "px-3 py-2.5",
                isActive
                  ? "bg-background-secondary-default text-text-primary"
                  : "text-text-secondary hover:bg-background-secondary-hover hover:text-text-primary",
              )
            }
          >
            <span className="relative flex items-center justify-center">
              <Icon {...ICON_PROPS} />
              {collapsed && item.badge != null && (
                <span
                  className="absolute -top-1 -right-1 size-2 rounded-full"
                  style={{ background: theme.color.severity.critical }}
                />
              )}
            </span>
            {!collapsed && <span className="flex-1">{item.label}</span>}
            {!collapsed && item.badge != null && (
              <Counter className="text-white" style={{ background: theme.color.severity.critical }}>
                {item.badge}
              </Counter>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}

export default function Sidebar({ railW, collapsed, criticalCount, onToggleSidebar }) {
  return (
    <div
      className="bui-scope motion-safe:transition-[width] motion-safe:duration-150 motion-safe:ease-out"
      style={{
        position: "fixed",
        left: 0,
        top: 64,
        bottom: 0,
        width: railW,
        background: theme.color.background,
        borderRight: `1px solid ${theme.color.border}`,
        padding: "16px 12px",
        display: "flex",
        flexDirection: "column",
        boxSizing: "border-box",
        zIndex: 90,
        overflowY: "auto",
      }}
    >
      <NavList collapsed={collapsed} criticalCount={criticalCount} />

      <button
        type="button"
        onClick={onToggleSidebar}
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className="mt-auto flex shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border-button-default bg-transparent px-1 py-2.5 text-text-secondary outline-none hover:bg-background-secondary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      >
        {collapsed ? <PanelLeftOpen {...ICON_PROPS} size={18} /> : <PanelLeftClose {...ICON_PROPS} size={18} />}
      </button>
    </div>
  );
}
