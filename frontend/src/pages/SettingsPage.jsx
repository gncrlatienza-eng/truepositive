import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import SourcesTab from "../components/settings/SourcesTab";
import WhitelistTab from "../components/settings/WhitelistTab";
import RulesTab from "../components/settings/RulesTab";
import AutomationTab from "../components/settings/AutomationTab";
import NetworkTab from "../components/settings/NetworkTab";
import { Tab, TabList, Tabs } from "@/components/base/tabs/tabs";

const TABS = [
  { id: "sources", label: "Data sources" },
  { id: "rules", label: "Rules" },
  { id: "whitelist", label: "Whitelisting" },
  { id: "automation", label: "Automation" },
  { id: "network", label: "Remote access" },
];
const TAB_IDS = TABS.map((t) => t.id);

// Rendered inside AppShell: the shell provides the top bar and sidebar, and
// the Settings nav item stays highlighted while this page is active.
export default function SettingsPage() {
  const [searchParams] = useSearchParams();
  const initialTab = TAB_IDS.includes(searchParams.get("tab")) ? searchParams.get("tab") : "sources";
  const [tab, setTab] = useState(initialTab);

  return (
    <div className="bui-scope flex min-h-0 flex-1 flex-col overflow-hidden">
      <header className="px-4 pt-6 pb-4 sm:px-6">
        <h1 className="text-title-1-semibold text-text-primary">Settings</h1>
      </header>

      <div className="overflow-x-auto px-4 sm:px-6">
        <Tabs selectedKey={tab} onSelectionChange={(key) => setTab(String(key))}>
          <TabList aria-label="Settings sections" className="min-w-max">
            {TABS.map((t) => (
              <Tab key={t.id} id={t.id}>
                {t.label}
              </Tab>
            ))}
          </TabList>
        </Tabs>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pt-5 pb-8 sm:px-6">
        <div key={tab} className="tp-mini-pane-enter">
          {tab === "sources" && <SourcesTab />}
          {tab === "rules" && <RulesTab />}
          {tab === "whitelist" && <WhitelistTab />}
          {tab === "automation" && <AutomationTab />}
          {tab === "network" && <NetworkTab />}
        </div>
      </div>
    </div>
  );
}
