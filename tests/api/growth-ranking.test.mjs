import test from 'node:test';
import assert from 'node:assert/strict';
import { growthRankings, growthWindow, ROOKIE_MIN_BASE } from '../../shared/growthRanking.js';
import { createGrowthRankingHandler } from '../../api/get-growth-ranking.js';

test('growth window only accepts 7 or 30 days and ends on the KST day', () => {
  const now = new Date('2026-11-28T16:00:00Z');
  assert.deepEqual(growthWindow(undefined, now), { days: 7, start: '2026-11-22', end: '2026-11-29' });
  assert.deepEqual(growthWindow('30', now), { days: 30, start: '2026-10-30', end: '2026-11-29' });
  assert.equal(growthWindow('14', now), null);
});

test('only creators whose chats grew are ranked, rookies need a large enough base', () => {
  const window = { start: '2026-11-22' };
  const current = [
    { id: 'a', plot_interaction_count: 500, follower_count: 10, elo_score: 9 },
    { id: 'b', plot_interaction_count: ROOKIE_MIN_BASE * 3, follower_count: 4, elo_score: 5 },
    { id: 'flat', plot_interaction_count: 70, follower_count: 1, elo_score: 1 },
    { id: 'new', plot_interaction_count: 900, follower_count: 1, elo_score: 1 },
  ];
  const snapshots = [
    { id: 'a', record_date: window.start, plot_interaction_count: 100, follower_count: 7, elo_score: 4 },
    { id: 'b', record_date: window.start, plot_interaction_count: ROOKIE_MIN_BASE, follower_count: 4, elo_score: 5 },
    { id: 'flat', record_date: window.start, plot_interaction_count: 70, follower_count: 1, elo_score: 1 },
    { id: 'new', record_date: '2026-11-21', plot_interaction_count: 0, follower_count: 0, elo_score: 0 },
  ];
  const result = growthRankings(current, snapshots, window);
  assert.equal(result.pairs, 3);
  assert.equal(result.measured, 2);
  assert.deepEqual(result.rankings.map(row => row.id), ['b', 'a']);
  assert.equal(result.rankings[1].followers, 3);
  assert.deepEqual(result.rookies.map(row => row.id), ['b']);
});

test('handler rejects unsupported windows before touching the database', async () => {
  const sent = {};
  const res = { status(code) { sent.code = code; return this; }, json(body) { sent.body = body; return this; } };
  await createGrowthRankingHandler(null)({ method: 'GET', query: { days: '3' } }, res);
  assert.equal(sent.code, 400);
});
