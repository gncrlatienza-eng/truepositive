// Helpers shared by the Threat intel page and its components.

export const IOC_TYPES = [
  { value: "ip", label: "IP" },
  { value: "domain", label: "Domain" },
  { value: "hash", label: "File hash" },
];

const RECENT_LOOKUPS_KEY = "tp_intel_recent_lookups";
export const MAX_RECENT = 5;

export function loadRecent() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_LOOKUPS_KEY)) || [];
  } catch {
    return [];
  }
}

export function saveRecent(list) {
  try {
    localStorage.setItem(RECENT_LOOKUPS_KEY, JSON.stringify(list));
  } catch {
    // Best-effort: recents just won't survive a reload.
  }
}

export function downloadBlob(blob, filename) {
  const blobUrl = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}

// "MALWARE_C2" -> "Malware c2"
export function formatCategory(cat) {
  if (!cat) return "—";
  const lower = cat.replace(/_/g, " ").toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}
