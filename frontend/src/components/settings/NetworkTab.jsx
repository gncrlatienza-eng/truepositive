import { useEffect, useState } from "react";
import { api } from "../../utils/api";
import { CopyButton } from "../common/CopyButton";
import { OverviewCard } from "../overview/OverviewCard";
import { cx } from "@/utils/cx";

const LINK = "text-accent-400 hover:text-accent-300";

function Code({ children }) {
  return <code className="font-mono text-body-2-regular text-text-primary">{children}</code>;
}

// A copyable command: a code box with a copy button beside it.
function CommandRow({ value }) {
  return (
    <div className="my-2 flex items-center gap-2">
      <div className="min-w-0 flex-1 overflow-x-auto rounded-lg border border-border-table bg-background-primary-default px-3 py-2 font-mono text-body-2-regular whitespace-nowrap text-text-primary">
        $ {value}
      </div>
      <CopyButton value={value} label="Copy command" />
    </div>
  );
}

function Step({ n, title, children }) {
  return (
    <li className="flex gap-4">
      <span
        aria-hidden="true"
        className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border-table text-body-2-medium text-text-secondary"
      >
        {n}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="m-0 text-body-medium text-text-primary">{title}</h3>
        <div className="text-body-2-regular text-text-secondary">{children}</div>
      </div>
    </li>
  );
}

function StatusRow({ state, children }) {
  const dot = { ok: "bg-status-lime-text", bad: "bg-status-rose-text", idle: "bg-text-tertiary" }[state];
  return (
    <p className="m-0 flex items-center gap-3 text-body-regular text-text-primary">
      <span aria-hidden="true" className={cx("size-2 shrink-0 rounded-full", dot)} />
      <span>{children}</span>
    </p>
  );
}

// Guided setup for reaching this deployment over Tailscale instead of the
// public internet (README "Deploying over Tailscale" has the same steps). It
// does not run anything for the user: the backend runs in a Docker container
// with no view of the host's Tailscale daemon, so `tailscale serve` has to be
// run by a person in a terminal on the host. The two status checks are
// client-only and say so.
export default function NetworkTab() {
  const [apiOk, setApiOk] = useState(null); // null = checking

  const hostname = typeof window !== "undefined" ? window.location.hostname : "";
  const onTailnet = /\.ts\.net$/i.test(hostname);

  useEffect(() => {
    api
      .get("/health")
      .then(() => setApiOk(true))
      .catch(() => setApiOk(false));
  }, []);

  return (
    <div className="bui-scope flex max-w-3xl flex-col gap-6">
      <p className="m-0 text-body-regular text-text-secondary">
        Reach this deployment from your other devices, or from people you invite, over your own private Tailscale
        network. Nothing is exposed to your LAN or the public internet.
      </p>

      <OverviewCard title="Current connection" bodyClassName="flex flex-col gap-3 px-5 pb-5">
        <StatusRow state={onTailnet ? "ok" : "idle"}>
          {onTailnet ? "Viewing this page over Tailscale" : "Not a Tailscale address yet"} (<Code>{hostname}</Code>)
        </StatusRow>
        <StatusRow state={apiOk === null ? "idle" : apiOk ? "ok" : "bad"}>
          {apiOk === null
            ? "Checking whether the backend is reachable…"
            : apiOk
              ? "The backend is reachable from this address"
              : "The backend is not reachable from this address"}
        </StatusRow>
        <p className="m-0 text-body-2-regular text-text-tertiary">
          Both checks only use what this browser can see. They can&apos;t tell whether <Code>tailscale serve</Code> is
          running on the server.
        </p>
      </OverviewCard>

      <OverviewCard title="Set up Tailscale access" bodyClassName="px-5 pb-5">
        <ol className="m-0 flex list-none flex-col gap-6 p-0">
          <Step n={1} title="Install Tailscale on the machine that runs this app's Docker containers">
            Free from{" "}
            <a href="https://tailscale.com/download" target="_blank" rel="noreferrer" className={LINK}>
              tailscale.com/download
            </a>
            , then sign in.
          </Step>

          <Step n={2} title="Find your MagicDNS name">
            Run this on that machine. The name is the <Code>DNSName</Code> value, like{" "}
            <Code>yourhost.tailnet-name.ts.net</Code>.
            <CommandRow value="tailscale status" />
          </Step>

          <Step n={3} title="Fill in your .env">
            Copy <Code>env.example</Code> to <Code>.env</Code>, then set real values for all of these. The deployment
            won&apos;t start with a blank or default one.
            <pre className="my-2 overflow-x-auto rounded-lg border border-border-table bg-background-primary-default px-3 py-2 font-mono text-body-2-regular text-text-primary">
              {`TS_HOSTNAME=<your MagicDNS name from step 2>
POSTGRES_PASSWORD=<a real password>
JWT_SECRET=<a real random secret>
CREDENTIAL_ENCRYPTION_KEY=<see the comment above it in env.example>`}
            </pre>
          </Step>

          <Step n={4} title="Start the stack with the Tailscale overlay">
            <CommandRow value="docker compose -f docker-compose.yml -f docker-compose.tailscale.yml up -d --build" />
            This binds the backend and frontend to a loopback address only. Your tailnet gets access in the next step.
          </Step>

          <Step n={5} title="Expose it to your tailnet (one time)">
            On the same machine:
            <CommandRow value="tailscale serve --bg 3100" />
            The first time anyone on your tailnet uses Serve, it prints an approval link. Open it and confirm in the
            Tailscale admin console. After that it keeps running in the background, including after reboots.
          </Step>

          <Step n={6} title="Open it from another device">
            On any device signed into the same tailnet, go to <Code>https://&lt;your MagicDNS name&gt;</Code>. It is the
            same app, login and data.
          </Step>
        </ol>
      </OverviewCard>

      <OverviewCard title="Inviting other people" bodyClassName="flex flex-col gap-3 px-5 pb-5">
        <p className="m-0 text-body-2-regular text-text-secondary">
          Only devices on your tailnet can reach this deployment, and the app login is still required. To let someone
          in, invite them from the{" "}
          <a href="https://login.tailscale.com/admin/users" target="_blank" rel="noreferrer" className={LINK}>
            Tailscale admin console, Users
          </a>
          . Once they accept and install Tailscale, they can sign up or log in at the same address.
        </p>
        <p className="m-0 text-body-2-regular text-text-secondary">
          To run their own agent, they generate credentials in Settings, Data sources while viewing the dashboard at
          your Tailscale address; the Server URL shown there is already the right one. To build the agent installer
          yourself, see <Code>agent/README.md</Code>.
        </p>
      </OverviewCard>
    </div>
  );
}
