export function nextAchievementGoals(titles) {
  const seen = new Set();
  return titles.filter(({ earned, progress }) => (
    !earned && Number.isFinite(progress?.current) && Number.isFinite(progress?.max)
      && progress.current >= 0 && progress.current < progress.max
  )).sort((a, b) => b.progress.current / b.progress.max - a.progress.current / a.progress.max
    || a.progress.max - b.progress.max)
    .filter(({ progress }) => {
      if (seen.has(progress.label)) return false;
      seen.add(progress.label);
      return true;
    }).slice(0, 3);
}

function normalizeTag(value) {
  return typeof value === 'string' ? value.trim().replace(/^#+/, '').trim().toLowerCase() : '';
}

export function creatorTagStats(characters, scores = {}) {
  const counts = new Map();
  for (const plot of characters) {
    const tags = new Set([...(plot.hashtags || []), ...(plot.tags || [])].map(normalizeTag).filter(Boolean));
    for (const tag of tags) {
      const row = counts.get(tag) || { tag, plots: 0, interactions: 0 };
      row.plots += 1;
      row.interactions += Math.max(0, Number(plot.interactionCount) || 0);
      counts.set(tag, row);
    }
  }
  return {
    tags: [...counts.values()].sort((a, b) => b.interactions - a.interactions || b.plots - a.plots || a.tag.localeCompare(b.tag, 'ko')),
    unused: Object.entries(scores)
      .filter(([tag, score]) => score > 0 && !tag.endsWith('_agg') && !counts.has(normalizeTag(tag)))
      .sort((a, b) => b[1] - a[1]).slice(0, 3).map(([tag]) => tag),
  };
}
