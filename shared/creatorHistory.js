const DAY_MS = 86400000;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

export function kstDay(now = new Date()) {
  return new Date(now.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

export function daysBefore(day, count) {
  return new Date(Date.parse(`${day}T00:00:00Z`) - count * DAY_MS).toISOString().slice(0, 10);
}

export function buildCreatorHistory(rows, today, plotRows = [], plotTarget = null) {
  const sorted = [...rows].sort((a, b) => b.record_date.localeCompare(a.record_date));
  const baseline = sorted[0] || null;
  const sevenDayBaseline = sorted.find(row => row.record_date === daysBefore(today, 7)) || null;
  const plotBaselines = {};
  if (plotTarget != null) {
    for (const row of plotRows) {
      const distance = Math.abs(Date.parse(row.captured_at) - plotTarget);
      if (!row.plot_id || !Number.isFinite(distance) || !Number.isFinite(row.interaction_count)) continue;
      const current = plotBaselines[row.plot_id];
      if (!current || distance < current.distance) {
        plotBaselines[row.plot_id] = { interactionCount: row.interaction_count, capturedAt: row.captured_at, distance };
      }
    }
    for (const value of Object.values(plotBaselines)) delete value.distance;
  }
  return {
    found: Boolean(baseline),
    baseline,
    recordDate: baseline?.record_date || null,
    daysAgo: baseline ? Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${baseline.record_date}T00:00:00Z`)) / DAY_MS) : null,
    sevenDayBaseline,
    series: sorted.filter(row => row.record_date >= daysBefore(today, 7)).reverse().map(row => ({ date: row.record_date, interactionCount: row.plot_interaction_count })),
    plotBaselines,
    today,
  };
}
