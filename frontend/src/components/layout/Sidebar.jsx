import { useState } from "react";
import { Focusable } from "react-aria-components";
import { NavLink } from "react-router-dom";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { theme } from "../../styles/theme";
import { Counter } from "@/components/base/badges/counter";
import { Tooltip, TooltipTrigger } from "@/components/base/tooltip/tooltip";
import { cx } from "@/utils/cx";
import { NAV_GROUPS, SETTINGS_ITEM } from "./navConfig";

const ICON_STROKE = 1.6;

// One destination. Collapsed to the rail it shows the icon only, with a
// tooltip carrying the label; `touch` makes the rows 44px for the phone drawer.
function NavItem({ item, collapsed, touch, criticalCount, onNavigate }) {
  const Icon = item.icon;
  const badge = item.badgeKey === "critical" && criticalCount > 0 ? criticalCount : null;
  // react-aria opens the tooltip on keyboard focus; a mouse hover on a router
  // link doesn't reach it, so hover is wired by hand.
  const [tipOpen, setTipOpen] = useState(false);

  const link = (
    <NavLink
      to={item.to}
      onPointerEnter={(e) => e.pointerType === "mouse" && setTipOpen(true)}
      onPointerLeave={() => setTipOpen(false)}
      end={item.end}
      aria-label={collapsed ? item.label : undefined}
      onClick={onNavigate}
      className={({ isActive }) =>
        cx(
          "relative flex items-center gap-3 rounded-xl text-body-medium no-underline outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-border-focus-ring",
          touch ? "min-h-11 py-2.5" : "py-2.5",
          collapsed ? "justify-center px-1" : "px-3",
          isActive
            ? "bg-background-secondary-default text-text-primary"
            : "text-text-secondary hover:bg-background-secondary-hover hover:text-text-primary",
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span aria-hidden="true" className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-accent-400" />
          )}
          <span className="relative flex items-center justify-center">
            <Icon size={20} strokeWidth={isActive ? 2 : ICON_STROKE} aria-hidden="true" />
            {collapsed && badge != null && (
              <span
                className="absolute -top-1 -right-1 size-2 rounded-full"
                style={{ background: theme.color.severity.critical }}
              />
            )}
          </span>
          {!collapsed && <span className="flex-1">{item.label}</span>}
          {!collapsed && badge != null && (
            <Counter className="text-white" style={{ background: theme.color.severity.critical }}>
              {badge}
            </Counter>
          )}
        </>
      )}
    </NavLink>
  );

  if (!collapsed) return link;
  return (
    <TooltipTrigger delay={0} isOpen={tipOpen} onOpenChange={setTipOpen}>
      <Focusable>{link}</Focusable>
      <Tooltip size="md" placement="right" className="bui-scope">
        {item.label}
        {badge != null ? ` · ${badge} critical` : ""}
      </Tooltip>
    </TooltipTrigger>
  );
}

// The grouped destinations, shared by the desktop rail and the phone drawer.
// Group names show only while expanded; a collapsed rail separates groups
// with a hairline instead.
export function NavList({ collapsed = false, touch = false, criticalCount, onNavigate, withSettings = false }) {
  const itemProps = { collapsed, touch, criticalCount, onNavigate };
  return (
    <nav aria-label="Main" className="flex flex-col gap-4">
      {NAV_GROUPS.map((group, i) => (
        <div key={group.label} className="flex flex-col gap-1">
          {collapsed ? (
            i > 0 && <div aria-hidden="true" className="mx-2 mb-1 h-px bg-separator-border" />
          ) : (
            <span className="px-3 pb-1 text-caption-1-medium text-text-tertiary">{group.label}</span>
          )}
          {group.items.map((item) => (
            <NavItem key={item.to} item={item} {...itemProps} />
          ))}
        </div>
      ))}
      {withSettings && (
        <div className="flex flex-col gap-1 border-t border-separator-border pt-3">
          <NavItem item={SETTINGS_ITEM} {...itemProps} />
        </div>
      )}
    </nav>
  );
}

export default function Sidebar({ railW, collapsed, canToggle, criticalCount, onToggleSidebar }) {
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

      <div className="mt-auto flex flex-col gap-2 pt-4">
        <div className="border-t border-separator-border pt-3">
          <NavItem item={SETTINGS_ITEM} collapsed={collapsed} criticalCount={criticalCount} />
        </div>
        {canToggle && (
          <button
            type="button"
            onClick={onToggleSidebar}
            title={collapsed ? "Expand sidebar (Ctrl+B)" : "Collapse sidebar (Ctrl+B)"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border-button-default bg-transparent px-1 py-2.5 text-text-secondary outline-none hover:bg-background-secondary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            {collapsed ? (
              <PanelLeftOpen size={18} strokeWidth={ICON_STROKE} aria-hidden="true" />
            ) : (
              <PanelLeftClose size={18} strokeWidth={ICON_STROKE} aria-hidden="true" />
            )}
          </button>
        )}
      </div>
    </div>
  );
}
