import test from 'node:test';
import assert from 'node:assert/strict';
import { createCreatorHistoryHandler } from '../../api/get-creator-history.js';
import { buildCreatorHistory, daysBefore, kstDay } from '../../shared/creatorHistory.js';

const creatorId = '12345678-1234-1234-1234-123456789abc';
const plotId = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

function fakeClient(tables, calls, errors = {}) {
  return { from(name) {
    const chain = { select: () => chain, eq: () => chain, gte: () => chain, lt: () => chain, lte: () => chain, in: () => chain, order: () => chain,
      limit: count => { calls.push({ name, count }); return Promise.resolve({ data: tables[name] || [], error: errors[name] || null }); } };
    return chain;
  } };
}

function fakeResponse() {
  return { code: 200, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; }, end() { return this; } };
}

test('KST day and seven day baseline use calendar dates at midnight', () => {
  assert.equal(kstDay(new Date('2026-10-06T14:59:59Z')), '2026-10-06');
  assert.equal(kstDay(new Date('2026-10-06T15:00:00Z')), '2026-10-07');
  assert.equal(daysBefore('2026-10-07', 7), '2026-09-30');
  const response = buildCreatorHistory([
    { record_date: '2026-10-06', plot_interaction_count: 1200 },
    { record_date: '2026-09-30', plot_interaction_count: 800 },
  ], '2026-10-07', [
    { plot_id: plotId, interaction_count: 450, captured_at: '2026-09-29T15:00:00Z' },
    { plot_id: plotId, interaction_count: 470, captured_at: '2026-09-29T15:35:00Z' },
  ], Date.parse('2026-09-29T15:30:00Z'));
  assert.equal(response.daysAgo, 1);
  assert.equal(response.sevenDayBaseline.plot_interaction_count, 800);
  assert.equal(response.plotBaselines[plotId].interactionCount, 470);
  assert.deepEqual(response.series.map(point => point.date), ['2026-09-30', '2026-10-06']);
  assert.equal(buildCreatorHistory([{ record_date: '2026-10-06', plot_interaction_count: 1200 }], '2026-10-07').sevenDayBaseline, null);
});

test('history handler returns one response with the previous day, seven day trend, and plot baseline', async () => {
  const calls = [];
  const handler = createCreatorHistoryHandler(fakeClient({
    account_history: [
      { record_date: '2026-10-06', plot_interaction_count: 1200 },
      { record_date: '2026-09-30', plot_interaction_count: 800 },
    ],
    plot_history: [{ plot_id: plotId, interaction_count: 470, captured_at: '2026-09-29T15:35:00Z' }],
  }, calls), () => new Date('2026-10-06T15:30:00Z'));
  const res = fakeResponse();
  await handler({ method: 'GET', query: { id: creatorId, plotIds: plotId } }, res);
  assert.equal(res.code, 200);
  assert.equal(res.body.today, '2026-10-07');
  assert.equal(res.body.plotBaselines[plotId].interactionCount, 470);
  assert.deepEqual(calls.map(call => call.name), ['account_history', 'plot_history']);
});

test('history handler rejects invalid IDs before database access', async () => {
  const calls = [];
  const handler = createCreatorHistoryHandler(fakeClient({}, calls));
  const res = fakeResponse();
  await handler({ method: 'GET', query: { id: creatorId, plotIds: 'invalid' } }, res);
  assert.equal(res.code, 400);
  assert.deepEqual(calls, []);
});

test('plot snapshot failure keeps creator history available', async () => {
  const handler = createCreatorHistoryHandler(fakeClient({
    account_history: [{ record_date: '2026-10-06', plot_interaction_count: 1200 }],
  }, [], { plot_history: new Error('plot history unavailable') }), () => new Date('2026-10-06T15:30:00Z'));
  const res = fakeResponse();
  const previousError = console.error;
  console.error = () => {};
  try {
    await handler({ method: 'GET', query: { id: creatorId, plotIds: plotId } }, res);
  } finally {
    console.error = previousError;
  }
  assert.equal(res.code, 200);
  assert.equal(res.body.baseline.plot_interaction_count, 1200);
  assert.deepEqual(res.body.plotBaselines, {});
});
