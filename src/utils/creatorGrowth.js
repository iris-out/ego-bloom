export function metricChange(current, baseline) {
  if (!Number.isFinite(current) || !Number.isFinite(baseline) || current < 0 || baseline < 0) return null;
  const delta = current - baseline;
  return { delta, percent: baseline > 0 ? delta / baseline * 100 : null };
}

export function nextMilestone(value) {
  if (!Number.isFinite(value) || value < 0) return null;
  if (value < 1) return { previous: 0, target: 1, remaining: 1 - value, progress: 0 };
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const steps = [1, 2, 5, 10].map(step => step * magnitude);
  const index = steps.findIndex(step => step > value);
  const target = steps[index];
  const previous = steps[index - 1] ?? magnitude / 2;
  return { previous, target, remaining: target - value, progress: (value - previous) / (target - previous) * 100 };
}

export function tierTarget(tier, score) {
  if (!tier || !Number.isFinite(score) || score < 0) return null;
  const target = tier.key === 'champion'
    ? tier.min + (tier.nextGoalScore - tier.min) * (5 - tier.subdivision) / 4
    : tier.nextGoalScore;
  if (!Number.isFinite(target) || target <= score) return null;
  return { target, remaining: target - score, progress: Math.max(0, Math.min(100, tier.subProgress || 0)) };
}

export function baselineLabel(history) {
  if (!history?.baseline) return '첫 기록';
  if (Number.isInteger(history.daysAgo) && history.daysAgo > 0) return history.daysAgo === 1 ? '어제 기록 대비' : `${history.daysAgo}일 전 기록 대비`;
  if (/^\d{4}-\d{2}-\d{2}$/.test(history.recordDate || '')) return `${history.recordDate} 기록 대비`;
  return '이전 기록 대비';
}
