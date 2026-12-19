import { getEventGuide } from "../../data/eventGuides";

function Block({ label, children }) {
  return (
    <div className="flex flex-col gap-1">
      <h5 className="m-0 text-body-medium text-text-secondary">{label}</h5>
      <div className="text-body-regular text-text-primary">{children}</div>
    </div>
  );
}

function Bullets({ items }) {
  return (
    <ul className="m-0 list-disc pl-5">
      {items.map((c) => (
        <li key={c}>{c}</li>
      ))}
    </ul>
  );
}

// Curated educational content for the event types this app produces (see
// data/eventGuides.js). It renders inside a collapsed drawer section, and
// nothing at all for an event type with no guide yet.
export function EventGuide({ eventType }) {
  const guide = getEventGuide(eventType);
  if (!guide) return null;

  return (
    <div className="bui-scope flex flex-col gap-3 rounded-xl border border-border-table bg-background-primary-default p-4">
      <p className="m-0 text-body-2-regular text-text-tertiary">Event ID {guide.eventId}</p>
      <Block label="What it means">{guide.whatItMeans}</Block>
      <Block label="Why it matters">{guide.whyItMatters}</Block>
      <Block label="Common benign causes">
        <Bullets items={guide.commonCauses} />
      </Block>
      <Block label="What to check">
        <Bullets items={guide.whatToCheck} />
      </Block>
    </div>
  );
}
