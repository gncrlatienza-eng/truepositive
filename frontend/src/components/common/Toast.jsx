import { createContext, useContext } from "react";
import { Toaster, toast } from "@/components/base/toast/toast";

// The app's toast API (showToast(message, "success" | "error" | "info")),
// drawn by BoardUI's Toaster: stacked cards with status icons, a countdown
// that pauses on hover or focus, and a close button.
const ToastContext = createContext(null);

function showToast(message, variant = "info") {
  if (variant === "success") toast.success(message);
  else if (variant === "error") toast.error(message);
  else toast.info(message);
}

export function ToastProvider({ children }) {
  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <Toaster className="bui-scope" position="bottom-end" />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
