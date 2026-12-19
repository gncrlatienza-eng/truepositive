import { theme } from "../../styles/theme";
import { Chip } from "@/components/base/badges/chip";
import { SEVERITY_CHIP } from "../overview/OverviewCard";
import { severityLabel } from "../../utils/severity";

// The app's older Badge API (a theme colour), now drawn by BoardUI's Chip.
// The theme colour picks the chip's colour; anything else is neutral. New
// code uses Chip directly.
const CHIP_FOR_COLOR = new Map([
  [theme.color.severity.critical, "rose"],
  [theme.color.severity.high, "orange"],
  [theme.color.severity.medium, "yellow"],
  [theme.color.severity.ok, "lime"],
  [theme.color.accent, "cyan"],
  [theme.color.danger?.text, "rose"],
  [theme.color.safe?.text, "lime"],
]);

export function SeverityBadge({ severity, className = "", style }) {
  return (
    <Chip variant="bold" color={SEVERITY_CHIP[severity] ?? "neutral"} className={className} style={style}>
      {severityLabel(severity)}
    </Chip>
  );
}

// Generic status badge.
export function Badge({ color = theme.color.textMuted, children, className = "", style }) {
  return (
    <Chip variant="bold" color={CHIP_FOR_COLOR.get(color) ?? "neutral"} className={className} style={style}>
      {children}
    </Chip>
  );
}
