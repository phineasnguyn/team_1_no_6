import { test, expect } from '@playwright/test';

test('No15 · bộ lọc và thẻ có hoặc không có nhiệt độ cùng hàng', async ({ page }) => {
  await page.goto('/#/?page=1');
  await expect(page.locator('article')).toHaveCount(10);
  const filters = page.locator('#shop .filters');
  for (const width of [320, 390, 540, 640, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const row = await filters
      .locator('button')
      .evaluateAll((list) => list.map((b) => b.getBoundingClientRect().y));
    expect(Math.abs(row[0] - row[1]), String(width)).toBeLessThan(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (width === 1440) {
      const positions = await page
        .locator('article h3')
        .evaluateAll((headings) => headings.slice(0, 4).map((e) => e.getBoundingClientRect().top));
      expect(Math.max(...positions) - Math.min(...positions)).toBeLessThan(2);
    }
  }
});
test('No15 · cỡ trống, hết hàng, chọn bằng bàn phím và trạng thái nhìn thấy', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto('/#/?q=Siena');
  const card = page.locator('article');
  const buy = card.locator('.buy button');
  await expect(buy).toBeDisabled();
  const m = card.getByRole('button', { name: 'M', exact: true });
  await m.focus();
  await page.keyboard.press('Space');
  await expect(m).toHaveAttribute('aria-pressed', 'true');
  await expect(buy).toBeEnabled();
  const rect = await m.boundingBox();
  expect(Math.min(rect.width, rect.height)).toBeGreaterThanOrEqual(44);
  await expect(m).toHaveCSS('outline-style', 'solid');
  await card.locator('h3 button').click();
  const dialog = page.locator('dialog.piece');
  const chosen = dialog.getByRole('button', { name: 'M', exact: true });
  await expect(chosen).toHaveAttribute('aria-pressed', 'true');
  await expect(chosen).toHaveCSS('background-color', 'rgb(20, 46, 82)');
  await expect(dialog.getByText(/Cỡ M · Còn 5/)).toBeVisible();
  await page.keyboard.press('Escape');
  await page.goto('/#/?q=Original');
  await expect(card.locator('.sizes button:disabled')).toHaveCount(4);
  await expect(card.locator('.sizes')).toContainText('Hết tất cả các cỡ');
  await expect(buy).toBeDisabled();
});
for (const admin of [true, false]) {
  test(
    'No09/10/18 · đọc chi tiết không phải kéo ngang · ' + (admin ? 'admin' : 'user'),
    async ({ page, baseURL }) => {
      expect(process.env.TEST_DB).toBe('isolated');
      expect(['127.0.0.1', 'localhost']).toContain(new URL(baseURL).hostname);
      expect(
        (await page.request.get('/api/session.php', { maxRedirects: 0 })).headers()['x-winter-test'],
      ).toBe('isolated');
      await page.setViewportSize({ width: 320, height: 800 });
      await page.goto('/#/login');
      await page.locator('[autocomplete=username]').fill(admin ? 'admin001' : 'user1@example.test');
      await page.locator('[autocomplete=current-password]').fill(admin ? 'Admin123!' : 'User123!');
      await page.getByRole('button', { name: 'Đăng nhập' }).click();
      await expect(page.locator('h1')).toHaveText('Xin chào');
      await page.goto(admin ? '/#/admin/orders' : '/#/orders');
      await page.locator('tbody a').first().click();
      const table = page.locator('.table').filter({ hasText: 'Thành tiền' });
      await expect(table.locator('tbody tr').first()).toBeVisible();
      const fits = async (element) =>
        expect(await element.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
      await fits(table);
      // Stress layout without writing long fixture values into the database.
      await table
        .locator('tbody td')
        .first()
        .evaluate((el) => el.prepend('W'.repeat(100)));
      await page.getByText(/^Giao tới/).evaluate((el) => el.append('W'.repeat(70)));
      await fits(table);
      await fits(page.locator('html'));
      if (admin) {
        await page.goto('/#/admin/report');
        const panel = page.locator('details').filter({ hasText: 'Doanh thu và tồn kho theo cỡ' });
        await panel.locator('summary').click();
        await expect(panel.locator('tbody tr').first()).toBeVisible();
        await fits(panel.locator('.table'));
      }
    },
  );
}
test('No15 · cuộn hết cửa sổ thấp vẫn đóng được chi tiết bằng nút', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/#/?q=Siena');
  const trigger = page.locator('article h3 button');
  await trigger.click();
  const dialog = page.locator('dialog.piece');
  await dialog.locator('.buy button').evaluate((el) => el.scrollIntoView({ block: 'end' }));
  const close = dialog.getByRole('button', { name: 'Đóng chi tiết' });
  await expect(close).toBeInViewport({ ratio: 1 });
  expect(
    await close.evaluate((e) => {
      const box = e.getBoundingClientRect();
      return e.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
    }),
  ).toBeTruthy();
  await close.click();
  await expect(trigger).toBeFocused();
});
