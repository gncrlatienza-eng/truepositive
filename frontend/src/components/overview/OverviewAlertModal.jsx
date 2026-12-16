import { useEffect, useState } from "react";
import AlertDetailModal from "../alerts/AlertDetailModal";
import { getAlert, listRules, updateAlert } from "../../api/alerts";
import { useToast } from "../common/Toast";

// Opens the same alert detail window the Alerts page uses, from an alert
// queue row on the Overview. The queue only carries a summary of each
// alert, so the full alert (and its rule, for the name, event type and
// MITRE technique) is fetched when a row is opened. Acknowledge, escalate
// and resolve save straight away; `onChanged` lets the Overview refresh.
export function OverviewAlertModal({ alertId, onClose, onChanged }) {
  const showToast = useToast();
  const [alert, setAlert] = useState(null);
  const [rules, setRules] = useState(null);

  useEffect(() => {
    if (!alertId) {
      setAlert(null);
      return undefined;
    }
    let cancelled = false;
    getAlert(alertId)
      .then((a) => !cancelled && setAlert(a))
      .catch(() => {
        if (!cancelled) {
          showToast("Could not open that alert.", "error");
          onClose();
        }
      });
    if (!rules) {
      listRules()
        .then((r) => !cancelled && setRules(Array.isArray(r) ? r : (r?.items ?? [])))
        .catch(() => {});
    }
    return () => {
      cancelled = true;
    };
    // Rules are fetched once and kept; only a new alert id refetches.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alertId]);

  const rule = alert?.rule_id ? (rules ?? []).find((r) => r.id === alert.rule_id) : null;

  async function handleUpdate(payload) {
    try {
      const updated = await updateAlert(alert.id, payload);
      setAlert(updated);
      onChanged?.();
    } catch {
      showToast("Could not update that alert.", "error");
    }
  }

  return (
    <AlertDetailModal
      open={!!alertId && !!alert}
      onClose={onClose}
      alert={alert}
      ruleName={rule?.name ?? null}
      eventType={rule?.conditions?.event_type ?? null}
      mitreTechnique={rule?.mitre_technique ?? null}
      onUpdate={handleUpdate}
    />
  );
}
