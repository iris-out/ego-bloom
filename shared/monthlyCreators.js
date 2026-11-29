import { daysBefore, kstDay } from './creatorHistory.js';

export function monthlyCreatorDates(month, now = new Date()) {
  const currentMonth = kstDay(now).slice(0, 7);
  const value = month ?? daysBefore(`${currentMonth}-01`, 1).slice(0, 7);
  if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(value) || value >= currentMonth) return null;
  const start = `${value}-01`;
  const nextMonth = new Date(`${start}T00:00:00Z`);
  nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
  return { month: value, start, end: daysBefore(nextMonth.toISOString().slice(0, 10), 1) };
}

export function monthlyCreatorHighlights(creators, snapshots, { start, end }) {
  const first = new Map();
  const last = new Map();
  for (const row of snapshots) {
    if (row.record_date === start) first.set(row.id, row);
    if (row.record_date === end) last.set(row.id, row);
  }

  const winners = { interactions: null, followers: null };
  let eligible = 0;
  for (const creator of creators) {
    const before = first.get(creator.id);
    const after = last.get(creator.id);
    if (!before || !after) continue;
    eligible += 1;
    for (const [metric, column] of [['interactions', 'plot_interaction_count'], ['followers', 'follower_count']]) {
      if (!Number.isFinite(before[column]) || !Number.isFinite(after[column])) continue;
      const growth = after[column] - before[column];
      const winner = winners[metric];
      if (growth > 0 && (!winner || growth > winner.growth || (growth === winner.growth && creator.id < winner.id))) {
        winners[metric] = { ...creator, growth };
      }
    }
  }
  return { eligible, winners };
}
