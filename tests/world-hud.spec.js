import { test, expect } from '@playwright/test';

const building = { id: 'hud-creator', nickname: 'HUD 작가', tier_name: 'Gold', elo_score: 10000, x: 32, z: 32, height: 35, rank: 1 };

for (const [layout, group, name] of [
  ['flight', '항공기', '전투기'],
  ['drive', '차량', '세단'],
  ['walk', '도보', '도보'],
  ['combat', '차량', '전차'],
]) {
  test(`${layout} HUD exposes live instruments and preserves controls`, async ({ page }) => {
    test.setTimeout(90000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setViewportSize({ width: 640, height: 480 });
    await page.route('**/api/get-world-data', route => route.fulfill({ json: { buildings: [building] } }));
    await page.goto('/world');
    await page.getByRole('button', { name: /^싱글 플레이/ }).click();
    await expect(page.locator('.world-stage')).toHaveAttribute('data-ready', 'true', { timeout: 25000 });
    await page.getByRole('button', { name: '드라이브 시작, 단축키 스페이스바' }).click();
    const sheet = page.getByRole('dialog', { name: '탈것 선택' });
    await sheet.getByRole('tab', { name: new RegExp(group) }).click();
    await sheet.locator('.wui-ride-name').filter({ hasText: new RegExp(`^${name}$`) }).click();
    await sheet.getByRole('button', { name: '출발', exact: true }).click();
    await expect(page.locator('.wui-hybrid')).toHaveAttribute('data-layout', layout, { timeout: 15000 });

    if (layout === 'flight') {
      const throttle = page.getByRole('slider', { name: /비행기 스로틀/ });
      await throttle.press('Home');
      await expect(throttle).toHaveAttribute('aria-valuenow', '100', { timeout: 15000 });
      await throttle.press('End');
      await expect(throttle).toHaveAttribute('aria-valuenow', '0', { timeout: 15000 });
      await expect(page.getByRole('meter', { name: '고도', exact: true })).toHaveAttribute('aria-valuenow', /\d+/);
    } else if (layout === 'drive') {
      await expect(page.locator('.wui-drive-dial')).toBeVisible();
      await expect(page.getByRole('meter', { name: '속도', exact: true })).toHaveAttribute('aria-valuenow', /\d+/);
    } else if (layout === 'walk') {
      await expect(page.getByRole('meter', { name: '체력', exact: true })).toHaveAttribute('aria-valuenow', /\d+/);
      const shotgun = page.getByRole('button', { name: /산탄총, 단축키/ });
      await shotgun.click();
      await expect(shotgun).toHaveAttribute('aria-pressed', 'true', { timeout: 15000 });
      await expect(page.locator('.wui-fps-ammo-name')).toContainText('산탄총');
      await page.locator('.wui-hud-map-walk summary').click();
      await expect(page.locator('.wui-hud-map-walk')).toHaveAttribute('open', '');
    } else {
      await expect(page.locator('.wui-gauges')).toHaveCount(0);
      await expect(page.getByRole('meter', { name: '주포 장전' })).toHaveAttribute('aria-valuenow', '100', { timeout: 15000 });
      await expect(page.locator('.wui-combat-readout')).toContainText('발사 준비');
      await page.keyboard.down('Space');
      await expect(page.getByRole('meter', { name: '주포 장전' })).not.toHaveAttribute('aria-valuenow', '100', { timeout: 15000 });
      await page.keyboard.up('Space');
    }
    if (layout === 'flight' || layout === 'drive') {
      await page.getByRole('button', { name: '1인칭 시점, 단축키 C' }).click();
      await expect(page.locator('.wui-flight-panel,.wui-gauges')).toHaveCount(0);
    }
    expect(errors).toEqual([]);
  });
}
