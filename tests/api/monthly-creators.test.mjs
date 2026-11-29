import test from 'node:test';
import assert from 'node:assert/strict';
import { monthlyCreatorDates, monthlyCreatorHighlights } from '../../shared/monthlyCreators.js';
import { creatorTagStats, nextAchievementGoals } from '../../src/utils/creatorGoals.js';

test('monthly growth requires both boundary snapshots and only counts positive changes', () => {
  const now = new Date('2024-02-29T15:00:00Z');
  const dates = monthlyCreatorDates(undefined, now);
  assert.deepEqual(dates, { month: '2024-02', start: '2024-02-01', end: '2024-02-29' });
  assert.equal(monthlyCreatorDates('2024-03', now), null);
  assert.equal(monthlyCreatorDates('2024-02-extra', now), null);

  const creators = ['b', 'a', 'missing', 'flat'].map(id => ({ id }));
  const snapshot = (id, record_date, plot_interaction_count, follower_count) => ({ id, record_date, plot_interaction_count, follower_count });
  const rows = [
    snapshot('a', dates.start, 10, 10), snapshot('a', dates.end, 30, 20),
    snapshot('b', dates.start, 30, 3), snapshot('b', dates.end, 50, 30),
    snapshot('missing', dates.end, 900, 900),
    snapshot('flat', dates.start, 22, 6), snapshot('flat', dates.end, 22, 4),
    snapshot('blocked', dates.start, 0, 0), snapshot('blocked', dates.end, 900, 900),
  ];
  assert.deepEqual(monthlyCreatorHighlights(creators, rows, dates), {
    eligible: 3,
    winners: { interactions: { id: 'a', growth: 20 }, followers: { id: 'b', growth: 27 } },
  });
});

test('next achievements show the nearest unfinished threshold for each metric', () => {
  const goal = (id, label, current, max, earned = false) => ({ id, earned, progress: { label, current, max } });
  assert.deepEqual(nextAchievementGoals([
    goal('done', '대화', 15, 15, true),
    goal('early', '대화', 20, 25),
    goal('late', '대화', 20, 50),
    goal('followers', '팔로워', 9, 10),
    goal('invalid', '작품', 0, 0),
    { id: 'locked', earned: false },
  ]).map(goal => goal.id), ['followers', 'early']);
});

test('tag counts fold spelling and include each public plot once per tag', () => {
  const result = creatorTagStats([
    { hashtags: [' #BL ', 'bl', '순애'], tags: ['bl'], interactionCount: 30 },
    { tags: ['BL', '학원'], interactionCount: 7 },
  ], { bl: 100, 학원: 90, 무협: 70, sf: 15, fantasy_agg: 1000 });
  assert.deepEqual(result, {
    tags: [
      { tag: 'bl', plots: 2, interactions: 37 },
      { tag: '순애', plots: 1, interactions: 30 },
      { tag: '학원', plots: 1, interactions: 7 },
    ],
    unused: ['무협', 'sf'],
  });
});
