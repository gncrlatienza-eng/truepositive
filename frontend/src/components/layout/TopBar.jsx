import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogOut, Menu, PanelLeft, Search, Settings2 } from "lucide-react";
import { theme } from "../../styles/theme";
import { useAuth } from "../../context/AuthContext";
import { Avatar } from "@/components/base/avatar/avatar";
import {
  Dropdown,
  DropdownDivider,
  DropdownGroup,
  DropdownItem,
  DropdownPopover,
  DropdownTrigger,
} from "@/components/base/dropdown/dropdown";
import { Kbd } from "@/components/base/kbd/kbd";
import DeviceScope from "./DeviceScope";
import { ALL_NAV_ITEMS } from "./navConfig";

const ROLE_LABELS = { admin: "Admin", lead: "SOC Lead", analyst: "Analyst", read_only: "Read only" };

// The current page's name, from the one nav list the sidebar uses.
function pageNameFor(pathname) {
  const match = [...ALL_NAV_ITEMS].sort((a, b) => b.to.length - a.to.length).find((i) => pathname.startsWith(i.to));
  return match?.label || "";
}

function UserMenu({ isPhone }) {
  const { user, org, logout } = useAuth();
  const navigate = useNavigate();
  const role = ROLE_LABELS[user?.role] || user?.role;
  return (
    <Dropdown>
      <DropdownTrigger
        aria-label="Account menu"
        className="flex items-center gap-2.5 rounded-full border-0 bg-transparent p-0 text-text-primary max-sm:min-h-8 max-sm:min-w-8 max-sm:justify-center"
      >
        <Avatar size="lg" initials={(user?.full_name || "?").slice(0, 1).toUpperCase()} />
        {!isPhone && (
          <span className="hidden flex-col text-left leading-tight lg:flex">
            <span className="text-body-medium whitespace-nowrap">{user?.full_name}</span>
            <span className="text-caption-1-medium whitespace-nowrap text-text-secondary">{role}</span>
          </span>
        )}
      </DropdownTrigger>
      <DropdownPopover aria-label="Account" placement="bottom end" variant="compact" className="bui-scope w-[220px]">
        <DropdownGroup>
          <div className="px-2 py-1.5">
            <div className="text-body-medium text-text-primary">{user?.full_name}</div>
            <div className="text-caption-1-medium text-text-secondary">
              {role} · {org?.slug || "workspace"}
            </div>
          </div>
        </DropdownGroup>
        <DropdownDivider />
        <DropdownGroup>
          <DropdownItem onSelect={() => navigate("/settings")} className="text-text-primary">
            <Settings2 size={16} strokeWidth={1.6} aria-hidden="true" />
            Settings
          </DropdownItem>
          <DropdownItem onSelect={logout} className="text-text-primary">
            <LogOut size={16} strokeWidth={1.6} aria-hidden="true" />
            Log out
          </DropdownItem>
        </DropdownGroup>
      </DropdownPopover>
    </Dropdown>
  );
}

export default function TopBar({
  isPhone = false,
  onOpenMenu,
  onOpenSearch,
  canToggle = false,
  collapsed = false,
  onToggleSidebar,
}) {
  const { org } = useAuth();
  const location = useLocation();

  return (
    <div
      className="bui-scope"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: 64,
        background: theme.color.surface,
        borderBottom: `1px solid ${theme.color.border}`,
        padding: isPhone ? "0 8px" : "0 24px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        zIndex: 100,
        boxSizing: "border-box",
        gap: 16,
      }}
    >
      <div className="flex min-w-0 items-center gap-4">
        {isPhone && (
          <button
            type="button"
            aria-label="Open menu"
            onClick={onOpenMenu}
            className="flex size-11 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-text-primary outline-none hover:bg-background-secondary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <Menu size={20} strokeWidth={1.6} aria-hidden="true" />
          </button>
        )}
        {canToggle && (
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={!collapsed}
            title={collapsed ? "Expand sidebar (Ctrl+B)" : "Collapse sidebar (Ctrl+B)"}
            className="flex size-9 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-text-secondary outline-none hover:bg-background-secondary-hover hover:text-text-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <PanelLeft size={18} strokeWidth={1.6} aria-hidden="true" />
          </button>
        )}
        <Link
          to="/app"
          aria-label={isPhone ? "TruePositive, Overview" : undefined}
          className="flex items-center gap-2.5 text-text-primary no-underline max-sm:min-h-8 max-sm:min-w-8 max-sm:justify-center"
        >
          <img src="/tp-logo.png" alt="" width={30} height={30} className="shrink-0" />
          {!isPhone && (
            <span className="text-title-3-medium whitespace-nowrap">
              True<span style={{ color: theme.color.accent }}>Positive</span>
            </span>
          )}
        </Link>
        {!isPhone && (
          <>
            <div className="h-[22px] w-px bg-separator-border" />
            {/* The one place the org slug shows in the bar. No multi-org
                membership exists, so this links to Settings, not a switcher. */}
            <Link
              to="/settings"
              title="Org settings"
              className="flex items-center gap-2 rounded-md px-2.5 py-1.5 font-mono text-body-medium whitespace-nowrap text-text-primary no-underline hover:bg-background-secondary-hover"
            >
              <span className="size-[7px] shrink-0 rounded-full" style={{ background: theme.color.severity.ok }} />
              {org?.slug || "workspace"}
            </Link>
            <span className="hidden text-body-medium text-text-secondary xl:inline">
              {pageNameFor(location.pathname)}
            </span>
          </>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <DeviceScope isPhone={isPhone} />
        {/* Icon button on phones and tablets; a search-style field from 1024px. */}
        <button
          type="button"
          aria-label="Search"
          onClick={onOpenSearch}
          className={`flex size-11 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-text-secondary outline-none hover:bg-background-secondary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring ${isPhone ? "" : "lg:hidden"}`}
        >
          <Search size={20} strokeWidth={1.6} aria-hidden="true" />
        </button>
        {!isPhone && (
          <button
            type="button"
            onClick={onOpenSearch}
            className="hidden h-9 w-56 cursor-pointer items-center gap-2 rounded-lg border border-border-button-default bg-background-primary-default px-2.5 text-body-medium text-text-tertiary outline-none hover:border-border-button-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring lg:flex"
          >
            <Search size={16} strokeWidth={1.6} aria-hidden="true" />
            <span className="flex-1 text-left">Search or jump to…</span>
            <Kbd>Ctrl K</Kbd>
          </button>
        )}
        {!isPhone && <div className="h-[22px] w-px bg-separator-border" />}
        <UserMenu isPhone={isPhone} />
      </div>
    </div>
  );
}
