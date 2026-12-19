import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, FileText, ListChecks } from "lucide-react";
import { listAlerts, listRules } from "../../api/alerts";
import { listLogs } from "../../api/logs";
import { severityLabel } from "../../utils/severity";
import {
  CommandPalette,
  CommandPaletteItem,
  CommandPaletteSection,
} from "@/components/base/command-palette/command-palette";
import { ALL_NAV_ITEMS } from "./navConfig";

const MIN_CHARS = 2;
const DEBOUNCE_MS = 250;
const RESULT_LIMIT = 4;
const EMPTY = { logs: [], alerts: [], rules: [] };

// Ctrl/Cmd+K: jump to a page, or search logs, alerts and rules. Search uses
// the same endpoints the Logs and Alerts pages' own search boxes use, so
// there is no new backend surface. Choosing a result opens the page it lives
// on, filtered by the query.
export default function AppCommandPalette({ open, onOpenChange }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(EMPTY);

  const q = query.trim();
  const searching = q.length >= MIN_CHARS;

  useEffect(() => {
    if (!open) {
      setQuery("");
      setResults(EMPTY);
    }
  }, [open]);

  useEffect(() => {
    if (!searching) {
      setResults(EMPTY);
      return undefined;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      Promise.all([
        listLogs({ q, limit: RESULT_LIMIT }).catch(() => ({ items: [] })),
        listAlerts({ q, limit: RESULT_LIMIT }).catch(() => ({ items: [] })),
        listRules({ q }).catch(() => []),
      ]).then(([logsRes, alertsRes, rulesRes]) => {
        if (cancelled) return;
        setResults({
          logs: logsRes.items || [],
          alerts: alertsRes.items || [],
          rules: (Array.isArray(rulesRes) ? rulesRes : []).slice(0, RESULT_LIMIT),
        });
      });
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q, searching]);

  function handleAction(key) {
    const id = String(key);
    const encoded = encodeURIComponent(q);
    if (id.startsWith("nav:")) navigate(id.slice(4));
    else if (id.startsWith("alert:") || id === "all-alerts") navigate(`/app/alerts?q=${encoded}`);
    else if (id.startsWith("rule:")) navigate("/settings?tab=rules");
    else navigate(`/app/logs?q=${encoded}`);
  }

  const pages = ALL_NAV_ITEMS.filter((item) => !q || item.label.toLowerCase().includes(q.toLowerCase()));

  return (
    <CommandPalette
      isOpen={open}
      onOpenChange={onOpenChange}
      filter={null}
      inputValue={query}
      onInputChange={setQuery}
      onAction={handleAction}
      placeholder="Search logs, alerts and rules, or jump to a page"
      emptyState="Nothing found"
      className="bui-scope"
    >
      {pages.length > 0 && (
        <CommandPaletteSection title="Go to">
          {pages.map((item) => (
            <CommandPaletteItem key={item.to} id={`nav:${item.to}`} icon={item.icon}>
              {item.label}
            </CommandPaletteItem>
          ))}
        </CommandPaletteSection>
      )}
      {searching && results.alerts.length > 0 && (
        <CommandPaletteSection title="Alerts">
          {results.alerts.map((a) => (
            <CommandPaletteItem key={a.id} id={`alert:${a.id}`} icon={Bell} description={severityLabel(a.severity)}>
              {a.title}
            </CommandPaletteItem>
          ))}
        </CommandPaletteSection>
      )}
      {searching && results.logs.length > 0 && (
        <CommandPaletteSection title="Logs">
          {results.logs.map((l) => (
            <CommandPaletteItem key={l.id} id={`log:${l.id}`} icon={FileText} description={l.event_type}>
              {l.message}
            </CommandPaletteItem>
          ))}
        </CommandPaletteSection>
      )}
      {searching && results.rules.length > 0 && (
        <CommandPaletteSection title="Rules">
          {results.rules.map((r) => (
            <CommandPaletteItem
              key={r.id}
              id={`rule:${r.id}`}
              icon={ListChecks}
              description={severityLabel(r.severity)}
            >
              {r.name}
            </CommandPaletteItem>
          ))}
        </CommandPaletteSection>
      )}
      {searching && (
        <CommandPaletteSection title="Search everywhere">
          <CommandPaletteItem id="all-logs" icon={FileText}>
            {`Search all logs for “${q}”`}
          </CommandPaletteItem>
          <CommandPaletteItem id="all-alerts" icon={Bell}>
            {`Search all alerts for “${q}”`}
          </CommandPaletteItem>
        </CommandPaletteSection>
      )}
    </CommandPalette>
  );
}
