import { daysBefore, kstDay } from './creatorHistory.js';

export const GROWTH_WINDOWS = [7, 30];
// 기준 대화가 이보다 작으면 증가율이 수천 퍼센트로 튀므로 신예 증가율 순위에서 뺀다.
export const ROOKIE_MIN_BASE = 50000;

export function growthWindow(days, now = new Date()) {
  const value = days == null ? 7 : Number(days);
  if (!GROWTH_WINDOWS.includes(value)) return null;
  const end = kstDay(now);
  return { days: value, start: daysBefore(end, value), end };
}

const byId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** current 는 account_current 행, snapshots 는 start 날짜의 account_history 행이다.
 * 기간 안에 대화 수가 실제로 늘어난 제작자만 순위에 오른다. */
export function growthRankings(current, snapshots, { start }, limit = 50) {
  const base = new Map(snapshots.filter(row => row.record_date === start).map(row => [row.id, row]));
  let pairs = 0;
  const rows = [];
  for (const creator of current) {
    const before = base.get(creator.id);
    if (!before) continue;
    pairs += 1;
    const chats = creator.plot_interaction_count - before.plot_interaction_count;
    if (!Number.isFinite(chats) || chats <= 0) continue;
    rows.push({
      id: creator.id,
      nickname: creator.nickname,
      handle: creator.handle,
      profile_image_url: creator.profile_image_url ?? null,
      chats,
      base: before.plot_interaction_count,
      rate: before.plot_interaction_count > 0 ? chats / before.plot_interaction_count : null,
      followers: Number.isFinite(creator.follower_count - before.follower_count) ? creator.follower_count - before.follower_count : null,
      elo: Number.isFinite(creator.elo_score - before.elo_score) ? creator.elo_score - before.elo_score : null,
    });
  }
  const rankings = [...rows].sort((a, b) => b.chats - a.chats || byId(a, b)).slice(0, limit);
  const rookies = rows.filter(row => row.base >= ROOKIE_MIN_BASE && row.rate != null)
    .sort((a, b) => b.rate - a.rate || byId(a, b)).slice(0, 10);
  return { pairs, measured: rows.length, rankings, rookies };
}
