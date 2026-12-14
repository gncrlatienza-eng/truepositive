import { Bar } from "react-chartjs-2";
import { theme } from "../../styles/theme";
import { externalTooltipHandler } from "./chartSetup";
import { formatLocalHour } from "../../utils/time";

function pointLabel(p) {
  return formatLocalHour(p?.bucket_start) ?? p?.hour_label ?? "";
}

// Draws each peak column's count just above it, in text colour (never the
// series colour). Reads `options.plugins.tpPeakLabel = { indices }`.
const peakLabelPlugin = {
  id: "tpPeakLabel",
  afterDatasetsDraw(chart) {
    const indices = chart.options.plugins?.tpPeakLabel?.indices;
    if (!indices?.length) return;
    const { ctx } = chart;
    const bars = chart.getDatasetMeta(0).data;
    const values = chart.data.datasets[0].data;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillStyle = theme.color.text;
    ctx.font = `600 12px ${theme.font.body}`;
    for (const i of indices) {
      if (bars[i]) ctx.fillText(String(values[i]), bars[i].x, bars[i].y - 4);
    }
    ctx.restore();
  },
};

// One column per time bucket, for small whole-number counts (events per
// hour), in the spirit of Pi-hole's own queries-over-time chart. Marks
// follow the dataviz specs: columns at most 24px wide with a 4px rounded
// top and a square base, a solid hairline grid, readable axis text, and a
// per-column tooltip. `points`: [{ hour_label, bucket_start, count }].
//
// Columns are a softened accent (60%) so a full day of them doesn't read as
// a wall of saturated blocks; the hovered column goes to the full accent.
// `highlightPeak` draws the busiest column (every one, when hours tie) in
// the full accent with its count labelled.
export function HourColumns({ points, color = "rgba(0, 212, 255, 0.6)", height = 260, highlightPeak = false }) {
  if (!points || points.length === 0) {
    return (
      <div style={{ height, display: "flex", alignItems: "center", fontSize: 13, color: theme.color.textMuted }}>
        No data in this window yet.
      </div>
    );
  }

  const counts = points.map((p) => p.count);
  const peak = Math.max(...counts);
  const peakIndices = highlightPeak && peak > 0 ? counts.flatMap((c, i) => (c === peak ? [i] : [])) : [];
  const isPeak = new Set(peakIndices);

  const data = {
    labels: points.map(pointLabel),
    datasets: [
      {
        data: counts,
        backgroundColor: counts.map((_, i) => (isPeak.has(i) ? theme.color.accent : color)),
        hoverBackgroundColor: theme.color.accent,
        borderRadius: { topLeft: 4, topRight: 4 },
        borderSkipped: "bottom",
        maxBarThickness: 24,
        categoryPercentage: 0.8,
        barPercentage: 0.9,
      },
    ],
  };

  const axisText = { color: theme.color.textMuted, font: { size: 12 } };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 300 },
    interaction: { mode: "index", intersect: false },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: { ...axisText, maxRotation: 0, autoSkip: true, maxTicksLimit: 8 },
      },
      y: {
        beginAtZero: true,
        grid: { color: theme.color.border },
        border: { display: false },
        ticks: { ...axisText, precision: 0, maxTicksLimit: 4 },
      },
    },
    // Headroom so the peak labels never clip at the top edge.
    layout: { padding: { top: peakIndices.length > 0 ? 18 : 0 } },
    plugins: {
      legend: { display: false },
      tpPeakLabel: { indices: peakIndices },
      tooltip: {
        enabled: false,
        external: externalTooltipHandler,
        mode: "index",
        intersect: false,
        callbacks: {
          title: (items) => items[0]?.label ?? "",
          label: (ctx) => `${ctx.parsed.y} events`,
        },
      },
    },
  };

  return (
    <div style={{ height, width: "100%", minWidth: 0 }}>
      <Bar data={data} options={options} plugins={[peakLabelPlugin]} />
    </div>
  );
}
