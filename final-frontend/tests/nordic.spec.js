import { previewTargets } from '../../tests/editorial-preview.mjs';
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
    const listing = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/shop/products.php');
    await page.goto('/#/');
    const { data } = await (await listing).json();
    const first = page.locator('.feature').first();
    await expect(first).toBeVisible();
    await fits();
    const product = await first.locator('img').getAttribute('alt');
    const image = first.locator('img');
    const portrait = await image.getAttribute('src');
    const landscape = env.VITE_LOCAL_EDITORIAL
      ? previewTargets(approved, data.items).find((t) => t.portrait === portrait)?.landscape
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
test('Nordic · danh sách duyệt độc lập với DOM, giữ giới hạn trước khi lọc tồn', () => {
  const names = ['a', 'b', 'c', 'd'].map((ch) => ch.repeat(32) + '.jpg');
  const [a, b, c, d] = names;
  const wide = 'e'.repeat(32) + '.jpg';
  const config = [[a, wide, '0'], [b], [b, wide, '52'], [c, wide, '100'], [d, wide, '50']];
  const products = names.map((avatar) => ({ avatar, quantity: 1 }));
  expect(previewTargets(config, products).map((t) => t.avatar)).toEqual([a, c]);
  expect(
    previewTargets(
      [
        [a, b, '101'],
        [a, wide, '0'],
      ],
      products,
    )[0].wide,
  ).toBe(wide);
  products[0].quantity = 0;
  expect(previewTargets(config, [...products, { avatar: a, quantity: 1 }])[0].avatar).toBe(a);
  expect(previewTargets(config, products).map((t) => t.avatar)).toEqual([c]);
  products[2].avatar = '12.jpg';
  expect(previewTargets(config, products)).toEqual([]);
  expect(
    previewTargets(
      [
        [b, '../' + wide, '1'],
        [d, wide, '101'],
      ],
      products,
    ),
  ).toEqual([]);
});

// Use the same local allowlist as Vite. Derive eligible targets from the catalog,
// independently of the <source> nodes removed by the fallback handler.
if (approved.some(([, wide]) => wide)) {
  for (const scenario of ['bình thường', 'hết hàng', 'đổi ảnh']) {
    test('Nordic · lỗi từng nguồn ở 739/740px · ' + scenario, async ({ page }) => {
      const url = '/api/shop/products.php';
      const response = await page.request.get(url);
      expect(response.ok()).toBe(true);
      const catalog = await response.json();
      const items = catalog.data.items;
      const original = previewTargets(approved, items)[0];
      if (original && scenario !== 'bình thường') {
        const item = items.find((p) => p.avatar === original.avatar && p.quantity > 0);
        if (scenario === 'hết hàng') {
          item.quantity = 0;
          for (const size of item.sizes) size.quantity = 0;
        } else {
          // Public fixture, never a different user's uploaded portrait.
          item.avatar = '12.jpg';
        }
      }
      const targets = previewTargets(approved, items);
      await page.route('**' + url + '*', (route) => route.fulfill({ json: catalog }));
      await page.setViewportSize({ width: 739, height: 900 });
      const first = targets[0];
      let portraitFailures = 0;
      if (first)
        await page.route('**' + first.portrait, (r) => {
          portraitFailures++;
          return r.abort();
        });
      await page.goto('/#/');
      await expect(page.locator('.grid article')).toHaveCount(items.length);
      await expect
        .poll(() =>
          page
            .locator('.feature source')
            .evaluateAll((els) => els.map((el) => el.getAttribute('srcset'))),
        )
        .toEqual(targets.map((t) => t.landscape));
      if (original && !targets.some((t) => t.avatar === original.avatar)) {
        await expect(page.locator('.feature img[src="' + original.portrait + '"]')).toHaveCount(0);
      }
      if (!first) return;
      const banner = page
        .locator('.feature')
        .filter({ has: page.locator('img[src="' + first.portrait + '"]') });
      const image = banner.locator('img');
      await expect(image).toHaveCount(1);
      await banner.scrollIntoViewIfNeeded();
      await expect.poll(() => portraitFailures).toBeGreaterThan(0);
      await expect.poll(() => image.evaluate((el) => el.complete && el.naturalWidth === 0)).toBe(true);
      await page.setViewportSize({ width: 740, height: 900 });
      await expect.poll(() => currentImage(image)).toBe(first.landscape);
      await page.unroute('**' + first.portrait);
      let wideFailures = 0;
      await page.route('**' + first.landscape, (r) => {
        wideFailures++;
        return r.abort();
      });
      await page.reload();
      await banner.scrollIntoViewIfNeeded();
      await expect.poll(() => wideFailures).toBeGreaterThan(0);
      await expect.poll(() => currentImage(image)).toBe(first.portrait);
      await banner.click();
      await expect(page.locator('dialog.piece[open] img').first()).toHaveAttribute(
        'src',
        first.portrait,
      );
    });
  }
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
