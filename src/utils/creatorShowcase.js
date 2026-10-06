import { metricChange } from './creatorGrowth';

const MILLION = 1000000;

export function creatorHighlights(stats, characters, history) {
  const ranked = [...characters].sort((a, b) => (b.interactionCount || 0) - (a.interactionCount || 0));
  const total = Number.isFinite(stats?.plotInteractionCount) ? stats.plotInteractionCount : null;
  const sevenDay = metricChange(total, history?.sevenDayBaseline?.plot_interaction_count);
  const followerChange = metricChange(stats?.followerCount, history?.sevenDayBaseline?.follower_count);
  const series = (history?.series || [])
    .filter(point => /^\d{4}-\d{2}-\d{2}$/.test(point.date) && Number.isFinite(point.interactionCount))
    .map(point => ({ ...point, value: point.interactionCount }));
  if (total != null && history?.today) series.push({ date: history.today, value: total });

  const plotGrowth = ranked.map(plot => {
    const baseline = history?.plotBaselines?.[plot.id];
    const change = metricChange(plot.interactionCount, baseline?.interactionCount);
    return { ...plot, change, baselineDate: baseline?.capturedAt || null };
  });
  const measuredPlots = plotGrowth.filter(plot => plot.change)
    .sort((a, b) => b.change.delta - a.change.delta);

  return {
    total,
    sevenDay,
    followerChange,
    series,
    millionCount: ranked.filter(plot => (plot.interactionCount || 0) >= MILLION).length,
    topPlot: ranked[0] || null,
    plotRows: measuredPlots.length ? measuredPlots.slice(0, 3) : plotGrowth.slice(0, 3),
    plotRowsMeasured: measuredPlots.length > 0,
  };
}

export function creatorActivity(characters, now = new Date()) {
  const counts = new Map();
  for (const plot of characters) {
    for (const rawTag of new Set(plot.hashtags || plot.tags || [])) {
      const tag = String(rawTag).trim();
      if (tag) counts.set(tag, (counts.get(tag) || 0) + 1);
    }
  }
  const topTags = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko')).slice(0, 2);
  const validTime = value => {
    const time = Date.parse(value || '');
    return Number.isFinite(time) && time <= now.getTime() ? time : null;
  };
  const newest = Math.max(0, ...characters.map(plot => validTime(plot.createdAt || plot.createdDate) || 0));
  const modified = Math.max(0, ...characters.map(plot => validTime(plot.updatedAt) || 0));
  return { topTags, newest: newest || null, modified: modified || null };
}

export function sparklinePath(series) {
  if (series.length < 2) return '';
  const values = series.map(point => point.value);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const span = Math.max(1, high - low);
  return series.map((point, index) => {
    const x = 6 + index * 308 / (series.length - 1);
    const y = 76 - (point.value - low) * 64 / span;
    return `${index ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');
}
