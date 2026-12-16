import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogOut, Menu, Settings2 } from "lucide-react";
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
import GlobalSearch from "./GlobalSearch";

const ROLE_LABELS = { admin: "Admin", lead: "SOC Lead", analyst: "Analyst", read_only: "Read only" };

const CRUMB_LEAVES = [
  { prefix: "/app/logs", label: "Logs" },
  { prefix: "/app/alerts", label: "Alerts" },
  { prefix: "/app/incidents", label: "Incidents" },
  { prefix: "/app/reports", label: "Reports" },
  { prefix: "/app/intel", label: "Threat intel" },
  { prefix: "/settings", label: "Settings" },
  { prefix: "/app", label: "Overview" },
];

function crumbLeafFor(pathname) {
  return CRUMB_LEAVES.find((c) => pathname.startsWith(c.prefix))?.label || "";
}

function UserMenu({ isPhone }) {
  const { user, org, logout } = useAuth();
  const navigate = useNavigate();
  const role = ROLE_LABELS[user?.role] || user?.role;
  return (
    <Dropdown>
      <DropdownTrigger
        aria-label="Account menu"
        className="flex items-center gap-2.5 rounded-full border-0 bg-transparent p-0 text-text-primary"
      >
        <Avatar size="lg" initials={(user?.full_name || "?").slice(0, 1).toUpperCase()} />
        {!isPhone && (
          <span className="flex flex-col text-left leading-tight">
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

export default function TopBar({ isPhone = false, onOpenMenu }) {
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
            className="flex size-10 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-text-primary outline-none hover:bg-background-secondary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <Menu size={20} strokeWidth={1.6} aria-hidden="true" />
          </button>
        )}
        <Link to="/app" className="flex items-center gap-2.5 text-text-primary no-underline">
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
              className="flex items-center gap-2 whitespace-nowrap rounded-md px-2.5 py-1.5 font-mono text-body-medium text-text-primary no-underline hover:bg-background-secondary-hover"
            >
              <span className="size-[7px] shrink-0 rounded-full" style={{ background: theme.color.severity.ok }} />
              {org?.slug || "workspace"}
            </Link>
            <span className="text-body-medium text-text-secondary">{crumbLeafFor(location.pathname)}</span>
          </>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <GlobalSearch compact={isPhone} />
        {!isPhone && <div className="h-[22px] w-px bg-separator-border" />}
        <UserMenu isPhone={isPhone} />
      </div>
    </div>
  );
}
