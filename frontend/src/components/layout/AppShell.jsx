import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { theme } from "../../styles/theme";
import { useAuth } from "../../context/AuthContext";
import { getCriticalPanel } from "../../api/dashboard";
import { ErrorBoundary } from "../common/ErrorBoundary";
import AppCommandPalette from "./AppCommandPalette";
import { LinkButton } from "../common/LinkButton";
import TopBar from "./TopBar";
import Sidebar, { NavList } from "./Sidebar";
import { useIsPhone } from "../../hooks/useIsPhone";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { Drawer, DrawerBody, DrawerHeader } from "@/components/base/drawer/drawer";

const SIDEBAR_COLLAPSED_KEY = "tp_sidebar_collapsed";
// EXPANDED was 76 — sized for the old stacked (icon-above-label) nav item
// layout. Once labels moved beside the icons instead of under them, 76px
// wasn't remotely enough room for e.g. "INCIDENTS" next to a 22px icon —
// the text was getting clipped by the rail's own edge, not just visually
// cramped. Widened to fit icon + gap + the longest label with real margin.
const RAIL_WIDTH_EXPANDED = 200;
const RAIL_WIDTH_COLLAPSED = 60;

// Persists across every /app/* and /settings route via nested routing (see
// App.jsx) — sidebar/topbar never remount on navigation.
export default function AppShell() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "1");
  const [criticalCount, setCriticalCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const isPhone = useIsPhone();
  // Between phone and wide desktop the rail stays collapsed to leave room
  // for the page; the toggle returns at 1024px.
  const isTablet = useMediaQuery("(min-width: 768px) and (max-width: 1023px)");
  const location = useLocation();

  useEffect(() => {
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, collapsed ? "1" : "0");
  }, [collapsed]);

  useEffect(() => {
    // Not window-scoped — matches the real definition of "needs attention"
    // (all active critical alerts), independent of whatever time window the
    // dashboard page itself is currently showing.
    getCriticalPanel()
      .then((data) => setCriticalCount(data.count))
      .catch(() => {});
  }, []);

  const { user } = useAuth();
  const railCollapsed = collapsed || isTablet;
  const railW = isPhone ? 0 : railCollapsed ? RAIL_WIDTH_COLLAPSED : RAIL_WIDTH_EXPANDED;

  // Ctrl/Cmd+B toggles the rail, as in most app sidebars.
  useEffect(() => {
    function onKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b" && !isPhone && !isTablet) {
        e.preventDefault();
        setCollapsed((c) => !c);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isPhone, isTablet]);

  return (
    <div style={{ height: "100vh", overflow: "hidden", background: theme.color.background, color: theme.color.text }}>
      {/* First tab stop: hidden until focused, then jumps past the top bar and sidebar. */}
      <a
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main-content")?.focus();
        }}
        className="bui-scope sr-only z-[200] rounded-lg bg-background-secondary-default text-body-medium text-text-primary no-underline outline-none focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:border focus:border-border-table focus:px-4 focus:py-2 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      >
        Skip to main content
      </a>
      <TopBar
        isPhone={isPhone}
        onOpenMenu={() => setMenuOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        canToggle={!isPhone && !isTablet}
        collapsed={collapsed}
        onToggleSidebar={() => setCollapsed((c) => !c)}
      />
      {isPhone ? (
        <Drawer isOpen={menuOpen} onOpenChange={setMenuOpen} placement="start" size="sm" className="bui-scope">
          <DrawerHeader title="Menu" closeLabel="Close menu" />
          <DrawerBody>
            <NavList touch withSettings criticalCount={criticalCount} onNavigate={() => setMenuOpen(false)} />
          </DrawerBody>
        </Drawer>
      ) : (
        <Sidebar railW={railW} collapsed={railCollapsed} criticalCount={criticalCount} />
      )}
      <main
        id="main-content"
        tabIndex={-1}
        style={{
          outline: "none",
          marginLeft: railW,
          paddingTop: 64,
          height: "100vh",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          transition: isPhone ? "none" : "margin-left 150ms ease-out",
        }}
      >
        {user?.is_demo && (
          <div
            role="status"
            className="bui-scope mx-4 mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border border-border-table bg-background-secondary-default px-4 py-2.5 sm:mx-6"
          >
            <span className="text-body-regular text-text-secondary">
              You&apos;re viewing a read-only demo with sample data.
            </span>
            <LinkButton to="/onboarding" size="small">
              Create your workspace
            </LinkButton>
          </div>
        )}
        <ErrorBoundary key={location.pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <AppCommandPalette open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}
