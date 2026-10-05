import { test, expect } from '@playwright/test';

const id = '12345678-1234-1234-1234-123456789abc';
const plots = Array.from({ length: 6 }, (_, index) => ({
  id: `profile-plot-${index}`, name: `대표 캐릭터 ${index + 1}`, interactionCount: 3277000 - index * 200000,
  createdAt: '2025-03-01T00:00:00Z', hashtags: ['순애', '로맨스'],
  imageUrl: '/profile-fixture.svg',
}));

async function mockProfile(page, { empty = false, historyError = false } = {}) {
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/check-blocked') return route.fulfill({ json: { blocked: false } });
    if (path === '/api/get-rankings') return route.fulfill({ json: { rankings: empty ? [] : [{ id }] } });
    if (path === '/api/get-creator-history') return route.fulfill(historyError
      ? { status: 500, json: { error: 'fixture' } }
      : { json: { found: true, daysAgo: 3, baseline: { elo_score: 1000000, plot_interaction_count: 11000000, follower_count: 8800 } } });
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

test('profile rearranges one set of metrics and preserves actions across viewport sizes', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await mockProfile(page);
  await expect(page.getByText('3일 전 기록 대비', { exact: true })).toBeVisible();
  for (const theme of ['dark', 'light']) {
    await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const positions = await page.evaluate(() => {
        const rect = selector => document.querySelector(selector).getBoundingClientRect();
        return { overflow: document.documentElement.scrollWidth > innerWidth, metrics: rect('.creator-metrics').y, actions: rect('.creator-actions').y, sidebarRight: rect('.creator-identity-block').right, metricsLeft: rect('.creator-metrics').left };
      });
      expect(positions.overflow, `${theme}/${width}`).toBe(false);
      await expect(page.locator('.creator-metrics')).toHaveCount(1);
      if (width <= 700) {
        await expect(page.getByRole('progressbar', { name: '티어 진행률' })).toBeHidden();
        expect(positions.metrics).toBeLessThan(positions.actions);
      } else {
        await expect(page.getByRole('progressbar', { name: '티어 진행률' })).toBeVisible();
        expect(positions.metricsLeft).toBeGreaterThan(positions.sidebarRight);
      }
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: '즐겨찾기', exact: true }).click();
  await expect(page.getByRole('button', { name: '저장됨', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '대표 칭호 변경', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '칭호 설정' });
  await expect(dialog).toBeVisible();
  await dialog.locator('button:not([aria-label]):not([disabled])').first().click();
  const savedTitles = await page.evaluate(key => JSON.parse(localStorage.getItem('zeta_creator_badges'))[key], id);
  expect(Array.isArray(savedTitles)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: '대표 칭호 변경', exact: true })).toBeFocused();
  await page.getByRole('button', { name: '전체 6개', exact: true }).click();
  await expect(page.getByRole('tab', { name: '캐릭터', exact: true })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: '업적', exact: true }).click();
  await expect(page.getByRole('tab', { name: '업적', exact: true })).toHaveAttribute('aria-selected', 'true');
  await page.reload();
  await expect(page.getByRole('button', { name: '저장됨', exact: true })).toBeVisible();
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem('zeta_creator_badges'))[key], id)).toEqual(savedTitles);
  await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async text => { window.copiedProfile = text; } } }); });
  await page.getByRole('button', { name: '프로필 공유', exact: true }).click();
  await expect(page.getByText('프로필 링크를 복사했다.', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => window.copiedProfile)).toContain(`creator=${id}`);
  expect(errors).toEqual([]);
});

test('empty profiles and missing history retain the editor and honest status', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await mockProfile(page, { empty: true, historyError: true });
  await expect(page.getByText('이전 기록 조회 실패', { exact: true })).toBeVisible();
  await expect(page.locator('.creator-rank-status')).toHaveText('100위 밖');
  await expect(page.locator('.creator-works')).toHaveCount(0);
  await page.getByRole('button', { name: '대표 칭호 변경', exact: true }).click();
  await expect(page.getByRole('dialog', { name: '칭호 설정' })).toBeVisible();
  await expect(page.getByText('아직 획득한 칭호가 없다.', { exact: true })).toBeVisible();
});

test('obsolete and empty title preferences do not block the title picker', async ({ page }) => {
  await mockProfile(page);
  for (const ids of [['obsolete-1', 'obsolete-2', 'obsolete-3', 'obsolete-4'], []]) {
    await page.evaluate(({ id, ids }) => localStorage.setItem('zeta_creator_badges', JSON.stringify({ [id]: ids })), { id, ids });
    await page.reload();
    await page.getByRole('button', { name: '대표 칭호 변경', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: '칭호 설정' });
    const available = dialog.locator('button[aria-pressed="false"]:not([disabled])');
    expect(await available.count()).toBeGreaterThan(0);
    await available.first().click();
    expect(await dialog.locator('button[aria-pressed="true"]:not([disabled])').count()).toBe(1);
    await page.keyboard.press('Escape');
  }
});
