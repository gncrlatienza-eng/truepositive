import { CircleCheck, CircleX, Pause, TriangleAlert } from "lucide-react";
import Modal from "../common/Modal";
import { Chip } from "@/components/base/badges/chip";
import { LOCAL_SOURCE_CATALOG } from "../../data/logSourceCatalog";
import { computeSourceHealth } from "../../utils/sourceHealth";
import { formatFullTimestamp } from "../../utils/format";

// health.color (green / yellow / red / grey) -> icon and BoardUI status tones.
const HEALTH_TONE = {
  green: { Icon: CircleCheck, panel: "bg-status-lime-background text-status-lime-text" },
  yellow: { Icon: TriangleAlert, panel: "bg-status-yellow-background text-status-yellow-text" },
  red: { Icon: CircleX, panel: "bg-status-rose-background text-status-rose-text" },
  grey: { Icon: Pause, panel: "bg-background-tertiary-default text-text-secondary" },
};

function Fact({ label, mono, children }) {
  return (
    <div className="min-w-0 flex-1 basis-40 rounded-xl border border-border-table bg-background-primary-default p-3">
      <dt className="text-body-2-regular text-text-tertiary">{label}</dt>
      <dd className={`m-0 mt-0.5 break-words text-body-regular text-text-primary ${mono ? "font-mono" : ""}`}>
        {children}
      </dd>
    </div>
  );
}

// One source's health and what it records, opened from a row in Settings.
export default function SourceDetailModal({ open, onClose, source, agents }) {
  if (!source) return null;

  const health = computeSourceHealth(source, agents);
  const tone = HEALTH_TONE[health.color] ?? HEALTH_TONE.grey;
  const Icon = tone.Icon;

  const catalogEntry = source.type === "local" ? LOCAL_SOURCE_CATALOG.find((c) => c.path === source.path) : null;
  const description =
    catalogEntry?.description ||
    (source.type === "remote"
      ? `Reads from ${source.host || "a remote host"} over ${source.protocol?.toUpperCase() || "SSH"}.`
      : "Custom source with no catalog description.");

  return (
    <Modal open={open} onClose={onClose} title={source.name} width={480}>
      <div className="flex flex-col gap-4">
        <div className={`flex items-start gap-3 rounded-xl p-4 ${tone.panel}`}>
          <Icon size={20} strokeWidth={1.8} aria-hidden="true" className="mt-0.5 shrink-0" />
          <div className="min-w-0">
            <div className="text-body-medium">{health.label}</div>
            <div className="text-body-regular text-text-secondary">{health.reason}</div>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="m-0 text-body-medium text-text-secondary">What it records</h4>
            {catalogEntry?.recommended && (
              <Chip variant="bold" color="lime">
                Recommended
              </Chip>
            )}
            {catalogEntry?.needsAdmin && (
              <Chip variant="bold" color="orange">
                Needs Administrator
              </Chip>
            )}
          </div>
          <p className="m-0 text-body-regular text-text-primary">{description}</p>
        </div>

        <dl className="m-0 flex flex-wrap gap-3">
          <Fact label={source.type === "local" ? "Channel / path" : "Host"} mono>
            {source.type === "local" ? source.path || "—" : `${source.host}:${source.port}`}
          </Fact>
          <Fact label="Last collection attempt">
            {source.last_collected_at ? formatFullTimestamp(source.last_collected_at) : "Never reported yet"}
          </Fact>
        </dl>
      </div>
    </Modal>
  );
}
