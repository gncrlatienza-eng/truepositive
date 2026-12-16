// Shared by the Alerts page and the alert window, so status wording and the
// suggested OPEN -> ACK -> ESCALATED -> RESOLVED flow stay in one place. The
// backend doesn't enforce a state machine (any status can be set); this is
// only the UI's suggested next step.
export const STATUS_LABEL = { open: "Open", ack: "Acknowledged", escalated: "Escalated", resolved: "Resolved" };
export const NEXT_STATUS = { open: "ack", ack: "escalated", escalated: "resolved" };
export const NEXT_LABEL = { open: "Acknowledge", ack: "Escalate", escalated: "Resolve" };
