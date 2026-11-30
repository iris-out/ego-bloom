import test from 'node:test';
import assert from 'node:assert/strict';

import { findRankedCreator, introVariant } from '../../src/utils/profileIntro.js';

const ID = 'd0034402-9137-4894-bfd1-d3b6131fc626';
const rankings = [
  { id: ID, handle: 'yycherry' },
  { id: '11111111-1111-1111-1111-111111111111', handle: 'Kacao' },
];

test('findRankedCreator matches handle, uuid and zeta urls', () => {
  assert.deepEqual(findRankedCreator(rankings, '@yycherry')?.rank, 1);
  assert.deepEqual(findRankedCreator(rankings, 'kacao')?.rank, 2);
  assert.equal(findRankedCreator(rankings, ID)?.rank, 1);
  assert.equal(findRankedCreator(rankings, 'https://zeta-ai.io/ko/@Kacao')?.rank, 2);
  assert.equal(findRankedCreator(rankings, `https://zeta-ai.io/ko/creators/${ID}/profile`)?.rank, 1);
});

test('findRankedCreator returns null outside the top 100 or without data', () => {
  assert.equal(findRankedCreator(rankings, '@nobody'), null);
  assert.equal(findRankedCreator(undefined, '@yycherry'), null);
  assert.equal(findRankedCreator(rankings, null), null);
});

test('introVariant splits medals, orange A and decode', () => {
  assert.deepEqual([1, 2, 3, 4, 10, 11, 100].map(introVariant), ['gold', 'silver', 'bronze', 'orange', 'orange', 'decode', 'decode']);
});
