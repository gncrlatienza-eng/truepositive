import { AlertDialog } from "@/components/base/modal/modal";

// Confirm before a destructive action, drawn by BoardUI's AlertDialog (it
// asks for an answer: the backdrop doesn't dismiss it).
export default function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Delete",
  danger = true,
}) {
  return (
    <AlertDialog
      isOpen={open}
      onOpenChange={(o) => !o && onClose()}
      title={title}
      description={message}
      confirmLabel={confirmLabel}
      variant={danger ? "danger" : "default"}
      onConfirm={onConfirm}
      className="bui-scope"
    />
  );
}
