import { env } from 'node:process';
import { test, expect } from '@playwright/test';

const approved = (env.VITE_LOCAL_EDITORIAL || '').split(',').map((entry) => entry.trim().split(':'));
const currentImage = (img) =>
  img.evaluate((el) => el.complete && el.naturalWidth > 0 && new URL(el.currentSrc).pathname);

for (const width of [320, 390, 768, 1440]) {
  test('Nordic · tìm từ ảnh, chi tiết, zoom và điều hướng ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const fits = async () =>
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.goto('/#/');
    const first = page.locator('.feature').first();
    await expect(first).toBeVisible();
    await fits();
    const product = await first.locator('img').getAttribute('alt');
    const image = first.locator('img');
    const portrait = await image.getAttribute('src');
    const wide = approved.find(([file]) => portrait === '/api/web/avatar/' + file)?.[1];
    const landscape = wide
      ? '/api/web/collection/' + wide
      : await first.locator('source').evaluateAll((sources) => sources[0]?.srcset);
    const expected = landscape && width >= 740 ? landscape : portrait;
    await expect.poll(() => currentImage(image)).toBe(expected);
    await first.click();
    const detail = page.locator('dialog.piece');
    await expect(detail).toContainText(product);
    await expect(detail.locator('img').first()).toHaveAttribute('src', portrait);
    await page.keyboard.press('Escape');
    await expect(detail).not.toBeVisible();
    const search = page.getByLabel('Tìm sản phẩm');
    const start = await search.boundingBox();
    await search.fill('Ivory');
    await search.press('Enter');
    await expect(page.locator('article h3')).toHaveText(['Áo len Ivory']);
    await expect(first).toHaveCount(0);
    await fits();
    const end = await search.boundingBox();
    expect(Math.abs(start.x - end.x) + Math.abs(start.y - end.y)).toBeLessThan(2);
    await page.locator('article .photo').click();
    await expect(page.locator('dialog.zoom[open]')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.locator('article h3 button').click();
    await expect(detail).toContainText('Áo len Ivory');
    await fits();
    await detail.getByRole('button', { name: 'Đóng chi tiết' }).click();
    await page.locator('header .logo').click();
    await expect(first).toBeVisible();
  });
}
// Run with the same local allowlist as the preview. CI uses the stock collection.
if (approved[0][1]) {
  test('Nordic · lỗi riêng từng nguồn ảnh ở hai phía mốc 740px', async ({ page }) => {
    const [avatar, wide] = approved[0];
    const portrait = '/api/web/avatar/' + avatar;
    const landscape = '/api/web/collection/' + wide;
    const image = page.locator('.feature img').first();
    const narrow = { width: 739, height: 900 };
    const desktop = { width: 740, height: 900 };
    await page.setViewportSize(narrow);
    await page.route('**' + portrait, (r) => r.abort());
    await page.goto('/#/');
    await expect.poll(() => image.evaluate((el) => el.complete && el.naturalWidth === 0)).toBe(true);
    await page.setViewportSize(desktop);
    await expect.poll(() => currentImage(image)).toBe(landscape);
    await page.unroute('**' + portrait);
    await page.route('**' + landscape, (r) => r.abort());
    await page.reload();
    await expect.poll(() => currentImage(image)).toBe(portrait);
  });
}

for (const success of [true, false]) {
  test('Phản hồi thêm giỏ cũ không làm thay đổi chi tiết mở lại ' + success, async ({ page }) => {
    await page.setViewportSize({ width: success ? 320 : 1440, height: 620 });
    await page.route('**/api/shop/products.php*', (r) =>
      r.fulfill({
        json: {
          success: true,
          data: {
            categories: [],
            items: [
              {
                id: 11,
                avatar: '13.jpg',
                quantity: 2,
                price: 10000,
                name: 'W'.repeat(100),
                category: 'W'.repeat(50),
              },
            ],
            pagination: { page: 1, offset: 0, total_pages: 1, per_page: 10, total: 1 },
          },
        },
      }),
    );
    const started = Promise.withResolvers(),
      release = Promise.withResolvers();
    await page.route('**/api/session.php', (r) =>
      r.fulfill({
        json: { success: true, data: { csrf: 'test', actor: { id: 1, name: 'QA', role: 'user' } } },
      }),
    );
    await page.route('**/api/shop/cart.php', async (r) => {
      if (r.request().method() === 'GET')
        return r.fulfill({ json: { success: true, data: { count: 0 } } });
      started.resolve();
      await release.promise;
      return r.fulfill({ json: { success, data: { count: 1 }, message: 'Lỗi của lượt trước' } });
    });
    await page.goto('/#/');
    const hero = page.locator('.feature').first(),
      modal = page.locator('.piece');
    const bounds = await page.locator('header').boundingBox();
    await expect(hero).toBeVisible();
    const label = await hero.locator('.category').boundingBox();
    expect(label.x + label.width).toBeLessThanOrEqual(page.viewportSize().width);
    expect(label.y).toBeGreaterThan(bounds.height);
    await hero.click();
    await modal.getByRole('button', { name: 'Thêm vào giỏ' }).click();
    await started.promise;
    await page.keyboard.press('Escape');
    await hero.click();
    await expect(modal).toBeVisible();
    release.resolve();
    await expect(page.locator('.toast')).toContainText(success ? 'Đã thêm' : 'Lỗi của lượt trước');
    await expect(modal).toBeVisible();
    await expect(modal).not.toContainText('Lỗi của lượt trước');
  });
}
