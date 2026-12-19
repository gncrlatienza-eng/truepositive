import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ErrorBanner } from "../auth/fields";
import { deleteWhitelistEntry, listWhitelist } from "../../api/whitelist";
import ConfirmModal from "../common/ConfirmModal";
import AddWhitelistEntryModal from "./AddWhitelistEntryModal";
import { Button } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control/segmented-control";
import { Skeleton } from "@/components/base/skeleton/skeleton";

function EntryRow({ entry: e, onRemove }) {
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-xl border border-border-table bg-background-secondary-default p-3">
      <Chip variant="bold" color="neutral">
        {e.type.toUpperCase()}
      </Chip>
      <div className="min-w-0 flex-1 basis-56">
        <div className="truncate font-mono text-body-regular text-text-primary">{e.value}</div>
        <div className="truncate text-body-2-regular text-text-tertiary">
          {e.reason && `${e.reason} · `}added {new Date(e.created_at).toLocaleDateString()} by {e.created_by_email}
        </div>
      </div>
      {e.expires_at && (
        <span className={`text-body-2-regular ${e.is_active ? "text-text-secondary" : "text-status-rose-text"}`}>
          {e.is_active ? "expires" : "expired"} {new Date(e.expires_at).toLocaleDateString()}
        </span>
      )}
      <Button variant="secondary" size="small" className="text-status-rose-text" onClick={() => onRemove(e)}>
        Remove
      </Button>
    </li>
  );
}

export default function WhitelistTab() {
  const [mode, setMode] = useState("allow");
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);

  useEffect(() => {
    listWhitelist()
      .then(setEntries)
      .catch(() => setError("Could not load the whitelist. Try refreshing."))
      .finally(() => setLoading(false));
  }, []);

  async function confirmDelete() {
    if (!confirmTarget) return;
    setError("");
    try {
      await deleteWhitelistEntry(confirmTarget.id);
      setEntries((prev) => prev.filter((e) => e.id !== confirmTarget.id));
    } catch {
      setError("Could not remove that entry.");
    }
  }

  if (loading) {
    return (
      <div className="flex max-w-4xl flex-col gap-2">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-14 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  // Entries predating the allow/block split have no `kind` and are allow entries.
  const filtered = entries.filter((e) => (e.kind || "allow") === mode);

  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <ErrorBanner>{error}</ErrorBanner>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          aria-label="List"
          selectedKeys={[mode]}
          onSelectionChange={(keys) => {
            const next = [...keys][0];
            if (next) setMode(String(next));
          }}
        >
          <SegmentedControlItem id="allow">Allowlist</SegmentedControlItem>
          <SegmentedControlItem id="block">Blocklist</SegmentedControlItem>
        </SegmentedControl>
        {mode === "allow" ? (
          <Button size="small" onClick={() => setModalOpen(true)}>
            Add entry
          </Button>
        ) : (
          <Link to="/app/intel" className="text-body-medium text-accent-400">
            Block an indicator from Threat intel →
          </Link>
        )}
      </div>

      <p className="m-0 text-body-regular text-text-secondary">
        {filtered.length} {filtered.length === 1 ? "entry" : "entries"}
        {mode === "block" ? ". Block entries are created from the Block action on Threat intel." : ""}
      </p>

      {filtered.length === 0 ? (
        <p className="m-0 text-body-regular text-text-tertiary">
          {mode === "allow" ? "No allowlist entries yet." : "No blocked indicators yet."}
        </p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {filtered.map((e) => (
            <EntryRow key={e.id} entry={e} onRemove={setConfirmTarget} />
          ))}
        </ul>
      )}

      <ConfirmModal
        open={!!confirmTarget}
        onClose={() => setConfirmTarget(null)}
        onConfirm={confirmDelete}
        title="Remove entry?"
        message={`Remove "${confirmTarget?.value}" from the list?`}
        confirmLabel="Remove"
      />

      <AddWhitelistEntryModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={(entry) => setEntries((prev) => [entry, ...prev])}
      />
    </div>
  );
}
