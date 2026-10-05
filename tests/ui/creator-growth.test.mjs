import test from 'node:test';
import assert from 'node:assert/strict';
import { metricChange, nextMilestone, tierTarget, baselineLabel } from '../../src/utils/creatorGrowth.js';
import { getCreatorTier } from '../../src/utils/tierCalculator.js';

test('missing and invalid values do not become fabricated growth', () => {
  for (const baseline of [null, undefined, NaN, -1]) assert.equal(metricChange(100, baseline), null);
  assert.equal(metricChange(NaN, 100), null);
  assert.deepEqual(metricChange(30, 0), { delta: 30, percent: null });
  assert.deepEqual(metricChange(100, 100), { delta: 0, percent: 0 });
  assert.deepEqual(metricChange(75, 100), { delta: -25, percent: -25 });
});

test('milestones advance at the exact boundary and stay ahead of current value', () => {
  for (const [value, target] of [[0, 1], [1, 2], [2, 5], [5, 10], [99, 100], [100, 200], [500000, 1000000]]) {
    const goal = nextMilestone(value);
    assert.equal(goal.target, target);
    assert.equal(goal.remaining, target - value);
    assert.ok(goal.progress >= 0 && goal.progress < 100);
  }
  assert.equal(nextMilestone(-1), null);
  assert.equal(nextMilestone(null), null);
});

test('each tier division targets its immediate next boundary, including Champion', () => {
  for (const score of [0, 3000, 12000, 85000, 868500, 17370000, 78165000, 100000000, 150000000]) {
    const tier = getCreatorTier(score);
    const goal = tierTarget(tier, score);
    if (goal) {
      assert.ok(goal.target > score);
      assert.ok(goal.progress >= 0 && goal.progress <= 100);
      if (tier.subdivision > 1) assert.equal(getCreatorTier(goal.target + 1).subdivision, tier.subdivision - 1);
    }
  }
  assert.equal(tierTarget(getCreatorTier(1e15), 1e15), null);
});

test('baseline caption uses actual interval, never assumes yesterday', () => {
  assert.equal(baselineLabel({ found: false }), '첫 기록');
  assert.equal(baselineLabel({ baseline: {}, daysAgo: 1 }), '어제 기록 대비');
  assert.equal(baselineLabel({ baseline: {}, daysAgo: 5 }), '5일 전 기록 대비');
  assert.equal(baselineLabel({ baseline: {}, recordDate: '2026-09-30' }), '2026-09-30 기록 대비');
});
