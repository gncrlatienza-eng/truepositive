import { useEffect, useState } from "react";
import { TextInput } from "../auth/fields";
import { catalogForPlatform } from "../../data/logSourceCatalog";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Chip } from "@/components/base/badges/chip";

// entry.needsAdmin -> capabilities.event_log_reader_member, entry.requiresSysmon
// -> capabilities.sysmon_installed. Both catalog flags happen to gate on
// exactly one real capability each today (see logSourceCatalog.js) — this
// map is what ties a given entry to which capability field, if either ever
// needs more than one prerequisite it can grow into a list per entry.
const CAPABILITY_FOR_FLAG = { needsAdmin: "event_log_reader_member", requiresSysmon: "sysmon_installed" };

// Real-status badge for a catalog entry with a prerequisite flag, once the
// agent has actually reported a capability value (agent/tp_agent.py's
// _check_capabilities, via the heartbeat) — replaces the flat static badge
// below with what this specific agent observed, instead of a generic
// "this source type usually needs X" label with no check behind it.
function capabilityBadge(flagKey, capabilities) {
  const capKey = CAPABILITY_FOR_FLAG[flagKey];
  const value = capabilities ? capabilities[capKey] : null;
  if (value === true) {
    return (
      <Chip variant="bold" color="lime">
        {flagKey === "needsAdmin" ? "Verified: you have access" : "Verified: installed"}
      </Chip>
    );
  }
  if (value === false) {
    return (
      <Chip variant="bold" color="orange">
        {flagKey === "needsAdmin" ? "Will prompt for setup" : "Not installed, will prompt to install"}
      </Chip>
    );
  }
  return null;
}

// Named, checkbox-driven picker for local log sources — used by onboarding
// step 3 and Settings -> "Connect data source" so people don't have to
// already know the exact Windows Event Log channel name to get started.
// Mount with a `key={platform}` at the call site so switching platforms
// resets the selection instead of mixing stale entries from another catalog.
// `agentCapabilities` — the assigned agent's real, heartbeat-reported
// {event_log_reader_member, sysmon_installed} (or null/undefined before its
// first heartbeat, or when no agent is selected yet) — when present, swaps
// the static "Needs Administrator"/"Requires Sysmon installed" badges below
// for a real verified/not-yet status; falls back to the static badge
// whenever a given value hasn't been reported.
export default function LocalSourcePicker({
  platform = "windows",
  existingPaths = [],
  agentCapabilities = null,
  onChange,
}) {
  const catalog = catalogForPlatform(platform);
  // Recommended-but-unmet-prerequisite sources (needs Administrator, needs
  // Sysmon installed) are shown and still explicitly selectable, but not
  // auto-checked -- silently pre-enrolling a fresh setup into a channel
  // that will just fail forever, with the only feedback being a console
  // warning most people never see, is a worse default than asking for one
  // deliberate opt-in click from someone who's confirmed the prerequisite.
  const [sources, setSources] = useState(() =>
    catalog
      .filter((c) => c.recommended && !c.needsAdmin && !c.requiresSysmon && !existingPaths.includes(c.path))
      .map((c) => ({ name: c.name, path: c.path })),
  );
  const [addingCustom, setAddingCustom] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customPath, setCustomPath] = useState("");

  useEffect(() => {
    onChange(sources);
    // Only re-notify when the selection itself changes — including `onChange`
    // here would refire on every parent render (it's a fresh function each
    // time) and risks a render loop once the parent's setState comes back around.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sources]);

  function toggle(entry) {
    if (existingPaths.includes(entry.path)) return;
    setSources((prev) =>
      prev.some((s) => s.path === entry.path)
        ? prev.filter((s) => s.path !== entry.path)
        : [...prev, { name: entry.name, path: entry.path }],
    );
  }

  function addCustom() {
    const name = customName.trim();
    const path = customPath.trim();
    if (!name || !path || sources.some((s) => s.path === path)) return;
    setSources((prev) => [...prev, { name, path }]);
    setCustomName("");
    setCustomPath("");
    setAddingCustom(false);
  }

  function removeCustom(path) {
    setSources((prev) => prev.filter((s) => s.path !== path));
  }

  const customEntries = sources.filter((s) => !catalog.some((c) => c.path === s.path));

  return (
    <div className="bui-scope">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h4 className="m-0 text-body-medium text-text-primary">Choose what to collect</h4>
        <span className="text-body-2-regular text-text-secondary">{sources.length} selected</span>
      </div>

      <ul className="m-0 flex list-none flex-col p-0">
        {catalog.map((entry) => {
          const alreadyAdded = existingPaths.includes(entry.path);
          const checked = alreadyAdded || sources.some((s) => s.path === entry.path);
          return (
            <li key={entry.key} className={`border-t border-border-table py-3 ${alreadyAdded ? "opacity-60" : ""}`}>
              <Checkbox isSelected={checked} isDisabled={alreadyAdded} onChange={() => toggle(entry)}>
                <span className="flex flex-wrap items-center gap-2 text-body-medium text-text-primary">
                  {entry.name}
                  {alreadyAdded && (
                    <Chip variant="bold" color="lime">
                      Already added
                    </Chip>
                  )}
                  {!alreadyAdded && entry.recommended && (
                    <Chip variant="bold" color="lime">
                      Recommended
                    </Chip>
                  )}
                  {entry.needsAdmin &&
                    (capabilityBadge("needsAdmin", agentCapabilities) || (
                      <Chip variant="bold" color="yellow">
                        Needs Administrator
                      </Chip>
                    ))}
                  {entry.requiresSysmon &&
                    (capabilityBadge("requiresSysmon", agentCapabilities) || (
                      <Chip variant="bold" color="orange">
                        Requires Sysmon installed
                      </Chip>
                    ))}
                </span>
              </Checkbox>
              <div className="mt-1 ps-7">
                <div className="text-body-2-regular text-text-secondary">{entry.description}</div>
                <div className="font-mono text-body-2-regular text-text-tertiary">{entry.path}</div>
              </div>
            </li>
          );
        })}

        {customEntries.map((s) => (
          <li key={s.path} className="flex items-center gap-3 border-t border-border-table py-3">
            <div className="min-w-0 flex-1">
              <div className="text-body-medium text-text-primary">{s.name}</div>
              <div className="truncate font-mono text-body-2-regular text-text-tertiary">{s.path}</div>
            </div>
            <Button variant="secondary" size="small" onClick={() => removeCustom(s.path)}>
              Remove
            </Button>
          </li>
        ))}
      </ul>

      {addingCustom ? (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <div className="min-w-40 flex-1">
            <TextInput value={customName} onChange={(e) => setCustomName(e.target.value)} placeholder="Name" />
          </div>
          <div className="min-w-40 flex-1">
            <TextInput
              value={customPath}
              onChange={(e) => setCustomPath(e.target.value)}
              placeholder="Channel or file path"
            />
          </div>
          <Button variant="secondary" onClick={addCustom}>
            Add
          </Button>
          <Button variant="secondary" onClick={() => setAddingCustom(false)}>
            Cancel
          </Button>
        </div>
      ) : (
        <Button variant="secondary" size="small" className="mt-3" onClick={() => setAddingCustom(true)}>
          Add a custom source
        </Button>
      )}
    </div>
  );
}
