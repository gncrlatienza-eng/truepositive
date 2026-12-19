import { useState } from "react";
import { ChevronDown, Globe, Monitor, Plus } from "lucide-react";
import { ALL_SCOPE, useScope } from "../../context/ScopeContext";
import DeployRelayChildModal from "../agents/DeployRelayChildModal";
import {
  Dropdown,
  DropdownDivider,
  DropdownGroup,
  DropdownItem,
  DropdownPopover,
  DropdownTrigger,
} from "@/components/base/dropdown/dropdown";

const STATUS_DOT = {
  connected: "bg-status-lime-text",
  disconnected: "bg-status-orange-text",
  pending: "bg-text-tertiary",
};

// Which machine the Overview, Logs and Alerts are showing: all of them, or
// one device. It replaces the floating radial menu and its 2.6s full-screen
// transition, which blocked the page for a choice that should be instant.
// Hidden until the org has a hub (a primary agent): before that there is
// nothing meaningful to switch between. The hub also anchors "Deploy a device".
export default function DeviceScope({ isPhone }) {
  const { scope, setScope, agents, refreshAgents } = useScope();
  const [deployOpen, setDeployOpen] = useState(false);

  const hub = agents.find((a) => a.is_primary) || null;
  if (!hub) return null;

  const activeId = scope.mode === "agent" ? scope.agentId : "all";
  const active = agents.find((a) => a.id === activeId);
  const label = active ? active.name : "All machines";

  return (
    <>
      <Dropdown>
        <DropdownTrigger
          aria-label={`Showing ${label}. Change machine`}
          className={`inline-flex ${isPhone ? "h-11" : "h-9"} max-w-52 items-center gap-2 rounded-lg border border-border-button-default bg-transparent px-2.5 text-body-medium text-text-primary hover:bg-background-secondary-hover`}
        >
          {active ? (
            <Monitor size={16} strokeWidth={1.6} aria-hidden="true" />
          ) : (
            <Globe size={16} strokeWidth={1.6} aria-hidden="true" />
          )}
          {!isPhone && <span className="truncate">{label}</span>}
          <ChevronDown size={14} strokeWidth={1.6} aria-hidden="true" className="shrink-0 text-text-secondary" />
        </DropdownTrigger>
        <DropdownPopover aria-label="Machine" placement="bottom end" variant="compact" className="bui-scope w-[260px]">
          <DropdownGroup label="Show data from">
            <DropdownItem
              selected={activeId === "all"}
              onSelect={() => setScope(ALL_SCOPE)}
              className="text-text-primary"
            >
              <Globe size={16} strokeWidth={1.6} aria-hidden="true" />
              <span className="flex-1 text-left">All machines</span>
              <span className="text-body-2-regular text-text-tertiary">{agents.length}</span>
            </DropdownItem>
            {agents.map((a) => (
              <DropdownItem
                key={a.id}
                selected={activeId === a.id}
                onSelect={() => setScope({ mode: "agent", agentId: a.id })}
                className="text-text-primary"
              >
                <span
                  aria-hidden="true"
                  className={`size-2 shrink-0 rounded-full ${STATUS_DOT[a.status] ?? "bg-text-tertiary"}`}
                />
                <span className="min-w-0 flex-1 truncate text-left">{a.name}</span>
                <span className="text-body-2-regular text-text-tertiary">{a.status}</span>
              </DropdownItem>
            ))}
          </DropdownGroup>
          <DropdownDivider />
          <DropdownGroup>
            <DropdownItem onSelect={() => setDeployOpen(true)} className="text-text-primary">
              <Plus size={16} strokeWidth={1.6} aria-hidden="true" />
              Deploy a device
            </DropdownItem>
          </DropdownGroup>
        </DropdownPopover>
      </Dropdown>

      <DeployRelayChildModal
        open={deployOpen}
        hub={hub}
        onClose={() => setDeployOpen(false)}
        onChildCreated={refreshAgents}
      />
    </>
  );
}
