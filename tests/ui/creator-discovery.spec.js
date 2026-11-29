import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'block' });
const id = '12345678-1234-1234-1234-123456789abc';

test('mobile search opens a partial profile before plots and exposes goals and tags when ready', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let showPlots;
  const pending = new Promise(resolve => { showPlots = resolve; });
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/resolve-handle') return route.fulfill({ json: { id } });
    if (path === '/api/check-blocked') return route.fulfill({ json: { blocked: false } });
    if (path === '/api/get-rankings') return route.fulfill({ json: { rankings: [] } });
    if (path === '/api/get-creator-history') return route.fulfill({ json: { found: false, series: [] } });
    if (path.includes('/users/')) return route.fulfill({ json: { id, nickname: '제작자 테스트', username: 'tester' } });
    if (path.endsWith('/stats')) return route.fulfill({ json: { plotInteractionCount: 777, followerCount: 91 } });
    if (path === '/api/zeta/plots') {
      await pending;
      return route.fulfill({ json: { plots: [{ id, name: '대표 작품', interactionCount: 777, hashtags: ['순애'] }] } });
    }
    return route.fulfill({ json: {} });
  });
  await page.route('**/data/ranking_latest.json', route => route.fulfill({ json: { tagScores: { 순애: 50, 무협: 80 } } }));
  await page.goto('/');
  const search = page.getByRole('textbox', { name: '제작자 핸들 또는 프로필 URL' });
  await expect(search).toBeInViewport();
  await search.fill('https://zeta-ai.io/ko/@tester');
  await search.press('Enter');
  const consent = page.getByRole('dialog', { name: '검색 전 주의사항 (필독)' });
  await expect(consent).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await consent.getByRole('button', { name: /모두 읽었으며/ }).click();
  await consent.getByRole('button', { name: '확인했어요', exact: true }).click();
  await expect(page.getByRole('heading', { name: '제작자 테스트' })).toBeVisible();
  await expect(page.getByText('작품 목록을 불러오는 중이에요.')).toBeVisible();
  await expect(page.getByRole('heading', { name: '다음 업적' })).toHaveCount(0);
  showPlots();
  await expect(page.getByRole('heading', { name: '다음 업적' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '태그별 대화량' })).toBeVisible();
  await expect(page.getByText('#무협', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '업적 보기' }).click();
  await expect(page.getByRole('tab', { name: '업적' })).toHaveAttribute('aria-selected', 'true');
});

test('monthly ranking navigates to a winner and back to the same ranking state', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/get-rankings') return route.fulfill({ json: { rankings: Array.from({ length: 30 }, (_, rank) => ({ id: rank === 0 ? id : String(rank), nickname: `랭커 ${rank + 1}`, elo_score: 1000 })) } });
    if (path === '/api/get-monthly-creators') return route.fulfill({ json: { start: '2026-10-01', end: '2026-10-31', total: 30, eligible: 10, winners: { interactions: { id, nickname: '월간 대화 1위', growth: 1500 }, followers: null } } });
    if (path === '/api/check-blocked') return route.fulfill({ json: { blocked: false } });
    if (path.includes('/users/')) return route.fulfill({ json: { id, nickname: '월간 대화 1위', username: 'tester' } });
    if (path === '/api/zeta/plots') return route.fulfill({ json: { plots: [] } });
    return route.fulfill({ json: {} });
  });
  await page.route('**/data/ranking_latest.json', route => route.fulfill({ json: {} }));
  await page.goto('/');
  await page.getByRole('button', { name: '랭킹', exact: true }).click();
  await page.getByRole('button', { name: '월간 기록 보기' }).click();
  await expect(page.getByText(/두 날짜의 기록이 있는 10명/)).toBeVisible();
  await page.getByRole('button', { name: '2', exact: true }).click();
  const winner = page.getByRole('link', { name: /월간 대화 1위/ });
  await winner.click();
  await expect(page.getByRole('heading', { name: '월간 대화 1위' })).toBeVisible();
  await page.getByRole('button', { name: '뒤로가기' }).click();
  await expect(page.getByRole('button', { name: '랭킹', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('button', { name: '2', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(winner).toBeVisible();
});
