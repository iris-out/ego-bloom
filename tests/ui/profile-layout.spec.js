import { test, expect } from '@playwright/test';

test.use({ serviceWorkers: 'block' });
const id = '12345678-1234-1234-1234-123456789abc';
const plots = Array.from({ length: 6 }, (_, index) => ({
  id: `profile-plot-${index}`, name: `대표 캐릭터 ${index + 1}`, interactionCount: 3277000 - index * 200000,
  createdAt: '2025-03-01T00:00:00Z', hashtags: ['순애', '로맨스'], imageUrl: '/profile-fixture.svg', unlimitedAllowed: index === 0,
}));

async function mockProfile(page, { empty = false, historyError = false } = {}) {
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/check-blocked') return route.fulfill({ json: { blocked: false } });
    if (path === '/api/get-rankings') return route.fulfill({ json: { rankings: empty ? [] : [{ id }] } });
    if (path === '/api/get-creator-history') return route.fulfill(historyError
      ? { status: 500, json: { error: 'fixture' } }
      : { json: { found: true, daysAgo: 3, today: '2026-10-06', baseline: { elo_score: 1000000, plot_interaction_count: 11000000, follower_count: 8800 }, sevenDayBaseline: { plot_interaction_count: 10400000, follower_count: 8400 }, series: [
        { date: '2026-09-29', interactionCount: 10400000 }, { date: '2026-10-01', interactionCount: 11000000 }, { date: '2026-10-04', interactionCount: 11700000 },
      ], plotBaselines: { 'profile-plot-0': { interactionCount: 2800000, capturedAt: '2026-09-29T00:00:00Z' }, 'profile-plot-1': { interactionCount: 2700000, capturedAt: '2026-09-29T00:00:00Z' } } } });
    if (path.includes('/users/')) return route.fulfill({ json: { id, nickname: '_레오', username: '_leo', profileImageUrl: '/profile-fixture.svg' } });
    if (path.endsWith('/stats')) return route.fulfill({ json: { plotInteractionCount: empty ? 0 : 12258000, followerCount: empty ? 0 : 9015, voicePlayCount: empty ? 0 : 7000 } });
    if (path === '/api/zeta/plots') return route.fulfill({ json: { plots: empty ? [] : plots } });
    return route.fulfill({ json: { success: true } });
  });
  await page.route('**/data/ranking_latest.json', route => route.fulfill({ json: { trendingPlots: [], bestPlots: [], newPlots: [] } }));
  await page.route('**/profile-fixture.svg*', route => route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="640"><rect width="480" height="640" fill="#334c70"/><circle cx="240" cy="220" r="130" fill="#8fbdff"/></svg>' }));
  await page.goto(`/profile?creator=${id}`);
  await expect(page.getByRole('heading', { name: '_레오', exact: true })).toBeVisible();
}

test('profile shows the proposed hero, growth, title strip, and hidden share card', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await mockProfile(page);
  await expect(page.getByText('3일 전 기록 대비', { exact: true })).toBeVisible();
  await expect(page.locator('.creator-hero-total')).toContainText('1225.8만');
  await expect(page.locator('.creator-hero')).toContainText('팔로워');
  await expect(page.locator('.creator-hero')).toContainText('9,015');
  await expect(page.locator('.creator-hero .creator-title-pill')).toHaveCount(3);
  await expect(page.locator('.creator-hero-metrics')).toContainText('+185.8만');
  await expect(page.locator('.creator-growth-panel')).toContainText('+185.8만');
  await expect(page.locator('.creator-growth-chart')).toBeVisible();
  await expect(page.locator('.creator-interval')).toHaveCount(3);
  await expect(page.locator('.creator-plot-panel')).toContainText('플롯별 증가');
  await expect(page.locator('.creator-plot-panel')).toContainText('+47.7만');
  await expect(page.locator('.creator-plot-row .creator-bar-track')).toHaveCount(2);
  await expect(page.locator('.creator-contribution svg')).toHaveAttribute('aria-label', /상위 3개 플롯 대화 비중/);
  await expect(page.locator('.creator-activity-panel')).toContainText('#순애');
  await expect(page.locator('.creator-tag-row .creator-bar-track')).toHaveCount(2);
  await expect(page.getByRole('dialog', { name: '공유 카드' })).toHaveCount(0);

  for (const theme of ['dark', 'light']) {
    await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
    for (const width of [320, 390, 768, 1100, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), `${theme}/${width}`).toBe(false);
      await expect(page.locator('.creator-hero')).toHaveCount(1);
      await expect(page.locator('.creator-title-pill')).toHaveCount(3);
      const badgePositions = await page.evaluate(() => ({
        lastPill: document.querySelector('.creator-title-pill:last-child').getBoundingClientRect().right,
        edit: document.querySelector('.creator-title-edit').getBoundingClientRect().left,
      }));
      expect(badgePositions.edit).toBeGreaterThan(badgePositions.lastPill);
      if (width <= 540) {
        const positions = await page.evaluate(() => ({ growth: document.querySelector('.creator-growth-panel').getBoundingClientRect().y, plots: document.querySelector('.creator-plot-panel').getBoundingClientRect().y }));
        expect(positions.plots).toBeGreaterThan(positions.growth);
        const sizes = await page.evaluate(() => ({ metric: parseFloat(getComputedStyle(document.querySelector('.creator-hero-metrics span')).fontSize), pill: parseFloat(getComputedStyle(document.querySelector('.creator-title-pill')).fontSize), rank: parseFloat(getComputedStyle(document.querySelector('.creator-tier-copy span')).fontSize) }));
        expect(sizes.metric).toBeGreaterThanOrEqual(12);
        expect(sizes.pill).toBeGreaterThanOrEqual(12);
        expect(sizes.rank).toBeGreaterThanOrEqual(12);
      }
      if (width >= 1100) {
        const positions = await page.evaluate(() => ({ heroRight: document.querySelector('.creator-hero').getBoundingClientRect().right, showcaseLeft: document.querySelector('.creator-showcase').getBoundingClientRect().left }));
        expect(positions.heroRight).toBeLessThan(positions.showcaseLeft);
        const pillRows = await page.locator('.creator-title-pill').evaluateAll(pills => pills.map(pill => pill.getBoundingClientRect().top));
        expect(new Set(pillRows).size).toBe(1);
        const details = await page.evaluate(() => {
          const title = document.querySelector('.creator-tier-copy a').getBoundingClientRect();
          const rank = document.querySelector('.creator-tier-copy span').getBoundingClientRect();
          const strip = getComputedStyle(document.querySelector('.creator-title-strip'));
          return { tierGap: rank.top - title.bottom, badgeBorder: strip.borderTopWidth, badgeBackground: strip.backgroundColor };
        });
        expect(details.tierGap).toBeLessThanOrEqual(6);
        expect(details.badgeBorder).toBe('0px');
        expect(details.badgeBackground).toBe('rgba(0, 0, 0, 0)');
      }
    }
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: '즐겨찾기', exact: true }).click();
  await expect(page.getByRole('button', { name: '즐겨찾기 해제', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '대표 칭호 편집', exact: true }).click();
  const editor = page.getByRole('dialog', { name: '대표 칭호 편집' });
  await expect(editor).toBeVisible();
  await expect(editor.getByText('3 / 3')).toBeVisible();
  await editor.locator('button[aria-pressed="true"]:not([disabled])').first().click();
  const savedTitles = await page.evaluate(key => JSON.parse(localStorage.getItem('zeta_creator_badges'))[key], id);
  expect(savedTitles).toHaveLength(2);
  await page.keyboard.press('Escape');
  await expect(editor).toBeHidden();
  await expect(page.getByRole('button', { name: '대표 칭호 편집', exact: true })).toBeFocused();

  await page.getByRole('button', { name: '전체 6개', exact: true }).click();
  await expect(page.getByRole('tab', { name: '캐릭터', exact: true })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: '업적', exact: true }).click();
  await expect(page.getByRole('tab', { name: '업적', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText('언리밋', { exact: true })).toHaveCount(0);
  await page.getByRole('tab', { name: '통계', exact: true }).click();
  await expect(page.getByText('언리밋 비율', { exact: true })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('button', { name: '즐겨찾기 해제', exact: true })).toBeVisible();
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem('zeta_creator_badges'))[key], id)).toEqual(savedTitles);

  await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async text => { window.copiedProfile = text; } } }); });
  await page.getByRole('button', { name: '공유', exact: true }).click();
  const share = page.getByRole('dialog', { name: '공유 카드' });
  await expect(share).toBeVisible();
  await share.getByRole('button', { name: '7일 증가' }).click();
  await expect(share.locator('.creator-share-value')).toContainText('+185.8만');
  await share.getByRole('button', { name: '링크 복사' }).click();
  expect(await page.evaluate(() => window.copiedProfile)).toContain(`creator=${id}`);
  const downloadPromise = page.waitForEvent('download');
  await share.getByRole('button', { name: '이미지 저장' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^ego-bloom-.*-growth\.png$/);
  await page.keyboard.press('Escape');
  await expect(share).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('empty profiles and missing history show honest states', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await mockProfile(page, { empty: true, historyError: true });
  await expect(page.getByText('이전 기록 조회 실패', { exact: true })).toBeVisible();
  await expect(page.locator('.creator-growth-panel')).toContainText('기록 조회 실패');
  await expect(page.locator('.creator-plot-panel')).toContainText('공개 플롯이 없어요.');
  await expect(page.locator('.creator-hero-tier')).toContainText('100위 밖');
  await page.getByRole('button', { name: '대표 칭호 편집', exact: true }).click();
  await expect(page.getByRole('dialog', { name: '대표 칭호 편집' })).toBeVisible();
  await expect(page.getByText('아직 획득한 칭호가 없어요.', { exact: true })).toBeVisible();
});

test('obsolete and empty title preferences keep the editor usable', async ({ page }) => {
  await mockProfile(page);
  for (const ids of [['obsolete-1', 'obsolete-2', 'obsolete-3', 'obsolete-4'], []]) {
    await page.evaluate(({ id, ids }) => localStorage.setItem('zeta_creator_badges', JSON.stringify({ [id]: ids })), { id, ids });
    await page.reload();
    await page.getByRole('button', { name: '대표 칭호 편집', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: '대표 칭호 편집' });
    const available = dialog.locator('button[aria-pressed="false"]:not([disabled])');
    expect(await available.count()).toBeGreaterThan(0);
    await available.first().click();
    expect(await dialog.locator('button[aria-pressed="true"]:not([disabled])').count()).toBe(1);
    await page.keyboard.press('Escape');
  }
});
