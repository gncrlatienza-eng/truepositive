import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CodeXml, Download, GraduationCap, MessageSquareText, Monitor, ShieldAlert, ShieldCheck } from "lucide-react";
import { theme } from "../styles/theme";
import { PrimaryLink, OutlineLink } from "../components/auth/fields";
import LivePipeline from "../components/landing/LivePipeline";
import LiveDashboard from "../components/landing/LiveDashboard";
import FeatureTabs from "../components/landing/FeatureTabs";
import { useLiveDemo } from "../components/landing/useLiveDemo";
import SoftAurora from "../components/landing/bits/SoftAurora";
import Magnet from "../components/landing/bits/Magnet";
import SectionDots from "../components/landing/SectionDots";
import StarBorder from "../components/landing/bits/StarBorder";
import SpotlightCard from "../components/landing/bits/SpotlightCard";
import "./landing.css";

// Marketing page (2026-11-06). Same dark tokens, font, buttons and dashboard
// components as the app, so the page is a preview of the product rather
// than a separate look. Motion comes from one simulation (useLiveDemo): an
// event arrives, a rule matches, an alert appears, and the dashboard
// updates, the same pipeline the product runs. It pauses while the tab is
// hidden and stays still for prefers-reduced-motion. React Bits pieces
// (components/landing/bits/) add quiet support: a soft aurora background
// behind the whole page, a travelling light and a magnetic pull on the demo
// button, a cursor spotlight on cards, and a rolling Events counter.
//
// On desktop each section fills one screen and scrolling settles on them
// (.lp-screen and html.lp-snap-root in landing.css); phones and short
// windows scroll normally.

const REPO_URL = "https://github.com/gncrlatienza-eng/truepositive";

// Every footer link points at something that exists: app routes, or files
// on the repo's main branch.
const FOOTER_LINKS = [
  {
    title: "Product",
    links: [
      { label: "Live demo", to: "/demo" },
      { label: "Log in", to: "/login" },
      { label: "Create a workspace", to: "/onboarding" },
    ],
  },
  {
    title: "Project",
    links: [
      { label: "GitHub", href: REPO_URL },
      { label: "Self-hosting guide", href: `${REPO_URL}/blob/main/docs/SELF_HOSTING.md` },
      { label: "Security policy", href: `${REPO_URL}/blob/main/SECURITY.md` },
      { label: "MIT license", href: `${REPO_URL}/blob/main/LICENSE` },
    ],
  },
];

// Icons sit beside a title as decoration, so screen readers skip them.
function IconTitle({ icon: Icon, children }) {
  return (
    <span className="lp-icon-title">
      <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
      {children}
    </span>
  );
}

const STEPS = [
  {
    icon: Download,
    title: "Install the agent",
    body: "Download the Windows installer from your dashboard and paste in the three values it shows. It starts with Windows and sends new events over HTTPS.",
  },
  {
    icon: ShieldCheck,
    title: "Rules check every event",
    body: "Detection rules mapped to MITRE ATT&CK score each event as it arrives, and known-bad IPs, domains and hashes from the threat feed are matched too.",
  },
  {
    icon: MessageSquareText,
    title: "Read what happened",
    body: "Anything that matters becomes an alert that says what happened, on which device, and why the rule fired.",
  },
];

const LIMITS = [
  {
    icon: Monitor,
    title: "Windows only, for now",
    body: "The agent collects Windows event logs. Linux collection exists in the code but isn't tested yet.",
  },
  {
    icon: ShieldAlert,
    title: "The installer isn't signed",
    body: "Windows SmartScreen warns the first time you run it. Choose More info, then Run anyway.",
  },
  {
    icon: GraduationCap,
    title: "Built to learn from",
    body: "A portfolio project and a teaching tool, not a replacement for a staffed security team.",
  },
  {
    icon: CodeXml,
    title: "Open source",
    body: "MIT licensed. Use the hosted version or run the whole stack yourself with Docker Compose.",
  },
];

// Adds .is-visible the first time an element scrolls into view.
function useInView(threshold = 0.4) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible, threshold]);
  return [ref, visible];
}

const buttonStyle = { display: "inline-flex", width: "auto", padding: "12px 24px", fontSize: 15 };

// The page's one primary action: a light travels around its border
// (React Bits StarBorder) and the button leans a few px toward the cursor
// (React Bits Magnet). Both hold still under prefers-reduced-motion.
function DemoButton() {
  return (
    <Magnet padding={60} magnetStrength={8} maxOffset={6}>
      <StarBorder
        as={Link}
        to="/demo"
        className="lp-star-cta"
        radius={999}
        thickness={1.5}
        color="#ffffff"
        backgroundColor={theme.color.accent}
        textColor={theme.color.background}
        borderColor={theme.color.accent}
      >
        Try the live demo
      </StarBorder>
    </Magnet>
  );
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function Nav() {
  return (
    <header className="lp-nav">
      <div className="lp-wrap lp-nav-inner">
        <Link to="/" className="lp-logo">
          <img src="/tp-logo.png" alt="" width={28} height={28} />
          TruePositive
        </Link>
        <nav className="lp-nav-links" aria-label="Page sections">
          <a href="#how-it-works">How it works</a>
          <a href="#features">Features</a>
          <a href={REPO_URL}>GitHub</a>
        </nav>
        <div className="lp-nav-actions">
          <Link to="/login" className="lp-nav-login">
            Log in
          </Link>
          <PrimaryLink to="/demo" style={{ ...buttonStyle, padding: "8px 16px", fontSize: 14 }}>
            Try the live demo
          </PrimaryLink>
        </div>
      </div>
    </header>
  );
}

function HowItWorks() {
  const [ref, visible] = useInView();
  return (
    <ol ref={ref} className={visible ? "lp-steps is-visible" : "lp-steps"}>
      {STEPS.map((step) => (
        <li key={step.title}>
          <h3>
            <IconTitle icon={step.icon}>{step.title}</IconTitle>
          </h3>
          <p>{step.body}</p>
        </li>
      ))}
    </ol>
  );
}

// The full-screen sections, in order, for the dot navigation.
const SECTIONS = [
  { id: "top", label: "Overview" },
  { id: "dashboard", label: "Live dashboard" },
  { id: "how-it-works", label: "How it works" },
  { id: "features", label: "Features" },
  { id: "limits", label: "What it is and isn't" },
  { id: "get-started", label: "Get started" },
];

// One full-screen section on desktop (see .lp-screen in landing.css). Its
// content fades and rises once as it comes into view.
function Screen({ className = "", children, ...rest }) {
  const [ref, visible] = useInView(0.25);
  return (
    <section ref={ref} className={`lp-screen ${visible ? "is-visible" : ""} ${className}`.trim()} {...rest}>
      {children}
    </section>
  );
}

// `backdrop`: rendered as the blurred, non-interactive background behind the
// login/signup modal (AuthModalShell), so it leaves page-level behaviour
// (scroll snapping on <html>, the section dots) to the real page.
export default function LandingPage({ backdrop = false }) {
  const live = useLiveDemo();
  const [reduceMotion] = useState(prefersReducedMotion);

  // Section-by-section scroll snapping is set on <html>, so add it only
  // while this page is mounted and take it off when leaving for the app.
  useEffect(() => {
    if (backdrop) return undefined;
    document.documentElement.classList.add("lp-snap-root");
    return () => document.documentElement.classList.remove("lp-snap-root");
  }, [backdrop]);

  return (
    <div
      className="lp"
      style={{
        "--lp-bg": theme.color.background,
        "--lp-surface": theme.color.surface,
        "--lp-raised": theme.color.raised,
        "--lp-border": theme.color.border,
        "--lp-border-strong": theme.color.borderStrong,
        "--lp-accent": theme.color.accent,
        "--lp-text": theme.color.text,
        "--lp-muted": theme.color.textMuted,
        // theme.color.textFaint (#666) is 3.2:1 on these surfaces, under the
        // 4.5:1 floor for body-size text; #8a8a8a is 5.0:1 on the lightest
        // card (#1a1a1a). Landing only for now; the app still uses #666.
        "--lp-faint": "#8a8a8a",
        "--lp-ok": theme.color.severity.ok,
        // theme.font.body already leads with Geist (app-wide); the landing
        // page also uses Geist Mono for its event feed.
        "--lp-font": theme.font.body,
        "--lp-mono": `'Geist Mono', ${theme.font.mono}`,
      }}
    >
      {/* Page-wide background, fixed behind every section (React Bits
          SoftAurora): a slow two-tone glow, brand cyan into deep blue, with
          no rainbow (spectrum 0). A single shader pass drawn below screen
          resolution, so it's light on the GPU; still under reduced motion.
          Topography.jsx in bits/ is the earlier, heavier alternative. */}
      <SoftAurora
        className="lp-bg"
        color1={theme.color.accent}
        color2="#2f5bd8"
        spectrum={0}
        speed={reduceMotion ? 0 : 0.25}
        scale={1.2}
        brightness={0.9}
        opacity={0.4}
        noiseAmplitude={0.8}
        bandHeight={0.55}
        bandSpread={0.8}
        mouseInfluence={0.15}
        clickPulse={false}
        intro={!reduceMotion}
      />

      <Nav />
      {!backdrop && <SectionDots sections={SECTIONS} />}

      <main>
        <section id="top" className="lp-screen lp-hero is-visible">
          <div className="lp-wrap lp-hero-grid">
            <div className="lp-hero-copy">
              <h1 className="lp-h1">Security logs, in plain English.</h1>
              <p className="lp-lede">
                TruePositive collects the event logs from your Windows PCs, checks each one against detection rules, and
                tells you what happened in words you don&apos;t need a security team to read.
              </p>
              <div className="lp-actions">
                <DemoButton />
                <OutlineLink to="/onboarding" style={buttonStyle}>
                  Create a workspace
                </OutlineLink>
              </div>
              <p className="lp-note">The demo is a read-only workspace with sample data. No signup.</p>
            </div>
            <LivePipeline stream={live.stream} active={live.active} activeAt={live.activeAt} />
          </div>
        </section>

        <Screen id="dashboard" className="lp-section" aria-labelledby="dashboard-heading">
          <div className="lp-wrap">
            <h2 id="dashboard-heading" className="lp-h2">
              Every device on one screen
            </h2>
            <p className="lp-section-lede">
              Which devices are reporting, how many events came in, and which alerts are still open. The alerts the feed
              above detects land here too.
            </p>
            <LiveDashboard dashboard={live.dashboard} />
            <p className="lp-caption">Sample data, drawn with the same components as the app.</p>
          </div>
        </Screen>

        <Screen id="how-it-works" className="lp-section lp-band" aria-labelledby="how-heading">
          <div className="lp-wrap">
            <h2 id="how-heading" className="lp-h2">
              How it works
            </h2>
            <p className="lp-section-lede">From install to your first alert, in three steps.</p>
            <HowItWorks />
          </div>
        </Screen>

        <Screen id="features" className="lp-section" aria-labelledby="features-heading">
          <div className="lp-wrap">
            <h2 id="features-heading" className="lp-h2">
              From alert to report
            </h2>
            <p className="lp-section-lede">
              Once an alert lands, work it, group it into an incident, report on it, and look up what&apos;s behind it.
            </p>
            <FeatureTabs />
          </div>
        </Screen>

        <Screen id="limits" className="lp-section" aria-labelledby="limits-heading">
          <div className="lp-wrap">
            <h2 id="limits-heading" className="lp-h2">
              What it is and isn&apos;t
            </h2>
            <p className="lp-section-lede">Worth knowing before you install it.</p>
            <ul className="lp-limits">
              {LIMITS.map((item) => (
                <li key={item.title}>
                  <SpotlightCard>
                    <strong>
                      <IconTitle icon={item.icon}>{item.title}</IconTitle>
                    </strong>
                    {item.body}
                  </SpotlightCard>
                </li>
              ))}
            </ul>
          </div>
        </Screen>

        {/* The closing call to action and the footer share the last screen:
            neither is tall enough to fill one on its own. */}
        <Screen id="get-started" className="lp-final" aria-labelledby="cta-heading">
          <div className="lp-wrap lp-cta">
            <h2 id="cta-heading" className="lp-h2">
              See it with sample data first.
            </h2>
            <div className="lp-actions">
              <DemoButton />
              <OutlineLink to="/onboarding" style={buttonStyle}>
                Create a workspace
              </OutlineLink>
            </div>
          </div>

          <footer className="lp-footer">
            <div className="lp-wrap lp-footer-grid">
              <div className="lp-footer-brand">
                <Link to="/" className="lp-logo">
                  <img src="/tp-logo.png" alt="" width={24} height={24} />
                  TruePositive
                </Link>
                <p>An open-source SIEM for small teams. MIT licensed.</p>
              </div>
              {FOOTER_LINKS.map((group) => (
                <nav key={group.title} aria-label={group.title}>
                  <p className="lp-footer-title">{group.title}</p>
                  <ul>
                    {group.links.map((link) => (
                      <li key={link.label}>
                        {link.to ? <Link to={link.to}>{link.label}</Link> : <a href={link.href}>{link.label}</a>}
                      </li>
                    ))}
                  </ul>
                </nav>
              ))}
            </div>
          </footer>
        </Screen>
      </main>
    </div>
  );
}
